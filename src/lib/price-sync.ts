/**
 * KrishiMitra price sync engine (server-only).
 *
 * Pulls live mandi prices for a WIDE VARIETY OF CROPS and accumulates them
 * day-by-day into the PriceRecord table, so today's + previous days' prices
 * build a permanent local history.
 *
 * Source chain (first success wins):
 *   1. Direct fetch: api.data.gov.in/resource/<AGMARKNET> with DATA_GOV_API_KEY
 *   2. Page-reader bridge: same API URL rendered through the SDK page_reader
 *      proxy (helps when the server's direct egress to data.gov.in is blocked)
 *   3. Web live digest: multi-query web search + page reads over APMC/mandi
 *      price pages, then LLM extraction of EVERY commodity price found.
 *      This is the workhorse when data.gov.in is unreachable - it typically
 *      returns 10-20 distinct crops per run.
 *   4. Gap-fill pass: targeted per-crop searches for important crops the
 *      digest missed (up to 6 crops per sync).
 *
 * The sync runs automatically:
 *   - every hour from instrumentation.ts (server boot scheduler)
 *   - on-demand whenever /api/market/prices detects stale data
 */
import "server-only";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { BASE_PRICES, istDate } from "@/lib/market-demo";

export const AGMARKNET_RESOURCE_ID = "35985678-0d79-46b4-9ed6-209f61a40a8d";
const SYNC_STATE_KEY = "market-prices";
const STALE_AFTER_MS = 60 * 60 * 1000; // 1 hour - keeps prices fresh all day
/** After a FAILED sync we retry sooner than the normal hourly gate. */
const RETRY_AFTER_FAIL_MS = 10 * 60 * 1000;
const MAX_ROWS_PER_SYNC = 1200;
const MAX_DIGEST_ROWS = 60;
const MAX_GAP_FILL_CROPS = 6;

export interface PriceRowInput {
  crop: string;
  market: string;
  district: string;
  state: string;
  min: number;
  max: number;
  modal: number;
  unit: string;
  priceDate: string;
  source: string;
}

export interface SyncSummary {
  status: "ok" | "partial" | "failed";
  source: string;
  inserted: number;
  priceDate: string | null;
  message: string;
  at: string;
}

type DataGovRecord = Record<string, unknown>;

/* --------------------------- crop canonicalisation ------------------------- */

/**
 * Map a raw commodity name (AGMARKNET variety style or web wording) to the
 * canonical crop names used across the app. Keeps the crop dropdown clean
 * ("Ragi (Finger Millet)" and "Ragi" collapse into one entry).
 */
export function canonicalCrop(raw: string): string {
  const s = raw.toLowerCase();
  const table: [RegExp, string][] = [
    [/tomato/, "Tomato"],
    [/green\s*chilli|chilli\s*\(green\)|green\s*mirchi/, "Green Chilli"],
    [/dry\s*chilli|chilli\s*\(dry\)|red\s*chilli|\bchilli\b|\bchilies?\b|\bmirchi\b|\bmirch\b/, "Chilli"],
    [/\bonion\b|\bbellary\b|\bshallot\b/, "Onion"],
    [/potato|\baloo\b|\balu\b/, "Potato"],
    [/paddy|\bdhan\b|\brice\b/, "Paddy"],
    [/wheat|\bgehu\b/, "Wheat"],
    [/maize|\bcorn\b|\bmakka\b/, "Maize"],
    [/\bragi\b|finger\s*millet/, "Ragi"],
    [/\bjowar\b|sorghum/, "Jowar"],
    [/groundnut|peanut/, "Groundnut"],
    [/cotton|kapas/, "Cotton"],
    [/pigeon\s*pea|\btur\b|\btoor\b|arhar|red\s*gram/, "Pigeon Pea (Tur)"],
    [/soya\s*bean|soybean/, "Soybean"],
    [/sunflower/, "Sunflower"],
    [/coconut|\bcopra\b/, "Coconut"],
    [/areca\s*nut|arecanut|betel\s*nut|\bsupari\b|\bareca\b/, "Arecanut"],
    [/banana|plantain/, "Banana"],
    [/mango|alphonso/, "Mango"],
    [/grape|draksha|raisin/, "Grapes"],
  ];
  for (const [re, name] of table) {
    if (re.test(s)) return name;
  }
  return raw.trim().slice(0, 80);
}

/* ------------------------------ record parsing ----------------------------- */

function field(rec: DataGovRecord, keys: string[]): string {
  for (const k of keys) {
    const v = rec[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

function toNum(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

/** Parse AGMARKNET date strings (DD/MM/YYYY, YYYY-MM-DD, DD-MM-YYYY) to ISO date. */
export function parsePriceDate(s: string): string | null {
  if (!s) return null;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  const t = Date.parse(s);
  if (!Number.isNaN(t)) return new Date(t).toISOString().slice(0, 10);
  return null;
}

function recordsToRows(records: DataGovRecord[], source: string): PriceRowInput[] {
  const rows: PriceRowInput[] = [];
  for (const rec of records) {
    const crop = canonicalCrop(field(rec, ["Crop", "crop", "Commodity", "commodity"]));
    const market = field(rec, ["Market", "market", "Market_Name", "market_name"]);
    const district = field(rec, ["District", "district"]);
    const state = field(rec, ["State", "state"]) || "Karnataka";
    const min = toNum(rec["Min_Price"] ?? rec["min_price"]);
    const max = toNum(rec["Max_Price"] ?? rec["max_price"]);
    const modal = toNum(rec["Modal_Price"] ?? rec["modal_price"]);
    const priceDate = parsePriceDate(field(rec, ["Price Date", "Price_Date", "price_date", "PriceDate"]));

    if (!crop || !market || !Number.isFinite(modal) || modal <= 0 || !priceDate) continue;
    if (!district) continue;

    rows.push({
      crop: crop.slice(0, 80),
      market: market.slice(0, 120),
      district: district.slice(0, 80),
      state: state.slice(0, 80),
      min: Number.isFinite(min) && min > 0 ? Math.round(min) : Math.round(modal * 0.92),
      max: Number.isFinite(max) && max > 0 ? Math.round(max) : Math.round(modal * 1.08),
      modal: Math.round(modal),
      unit: "₹/quintal",
      priceDate,
      source,
    });
  }
  return rows;
}

async function storeRows(rows: PriceRowInput[]): Promise<number> {
  let stored = 0;
  for (const row of rows.slice(0, MAX_ROWS_PER_SYNC)) {
    try {
      await db.priceRecord.upsert({
        where: {
          crop_market_priceDate: {
            crop: row.crop,
            market: row.market,
            priceDate: row.priceDate,
          },
        },
        create: row,
        update: {
          min: row.min,
          max: row.max,
          modal: row.modal,
          district: row.district,
          state: row.state,
          source: row.source,
        },
      });
      stored += 1;
    } catch {
      // skip malformed single row, keep the rest
    }
  }
  return stored;
}

/* ------------------------- source 1: direct fetch ------------------------- */

async function fetchFromDataGovDirect(apiKey: string): Promise<PriceRowInput[]> {
  const api = new URL(`https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`);
  api.searchParams.set("api-key", apiKey);
  api.searchParams.set("filters[state]", "Karnataka");
  api.searchParams.set("limit", "2000");
  api.searchParams.set("format", "json");

  const res = await fetch(api, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`data_gov_status_${res.status}`);
  const j = (await res.json()) as { records?: DataGovRecord[] };
  if (!Array.isArray(j.records) || j.records.length === 0) throw new Error("data_gov_empty");
  return recordsToRows(j.records, "AGMARKNET (data.gov.in)");
}

/* ----------------------- source 2: page-reader bridge ---------------------- */

async function fetchFromDataGovViaProxy(apiKey: string): Promise<PriceRowInput[]> {
  const api = new URL(`https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`);
  api.searchParams.set("api-key", apiKey);
  api.searchParams.set("filters[state]", "Karnataka");
  api.searchParams.set("limit", "2000");
  api.searchParams.set("format", "json");

  const zai = await ZAI.create();
  const res = (await zai.functions.invoke("page_reader", { url: api.toString() })) as {
    code?: number;
    data?: { html?: string; title?: string };
  };
  const html = String(res?.data?.html ?? "");
  // The reader wraps JSON payloads in a <pre> block; extract the JSON object.
  const start = html.indexOf("{");
  const end = html.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("data_gov_proxy_no_json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(html.slice(start, end + 1).replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
  } catch {
    throw new Error("data_gov_proxy_bad_json");
  }
  const records = (parsed as { records?: DataGovRecord[] })?.records;
  if (!Array.isArray(records) || records.length === 0) throw new Error("data_gov_proxy_empty");
  return recordsToRows(records, "AGMARKNET (via proxy)");
}

/* ------------------ source 3: web live digest (multi-crop) ----------------- */

interface DigestRow {
  crop: string;
  market: string;
  district: string;
  min: number | null;
  max: number | null;
  modal: number | null;
  date: string | null;
  source_url: string;
}

interface SearchResult {
  url: string;
  name: string;
  snippet: string;
}

/** Grouped queries so one sync covers ALL major Karnataka crops. */
const DIGEST_QUERIES: { q: string; recency_days: number }[] = [
  { q: "Karnataka APMC mandi prices today tomato onion potato modal price rupees quintal", recency_days: 3 },
  { q: "Bengaluru Kolar Mysuru Hubballi APMC mandi price today per quintal", recency_days: 3 },
  { q: "Karnataka mandi price today ragi jowar maize paddy wheat rupees quintal APMC", recency_days: 4 },
  { q: "Karnataka groundnut cotton soybean sunflower mandi price today quintal", recency_days: 4 },
  { q: "Karnataka chilli tur dal pigeon pea coconut arecanut mandi price today quintal", recency_days: 4 },
  { q: "Karnataka banana mango grapes green chilli market price today rupees quintal", recency_days: 5 },
];

/** Sites worth a full page read (listings of many commodity prices). */
const READABLE_DOMAIN_RE =
  /(commoditymarketlive|napanta|krashimitra|commodityonline|voiceofvillage|agmarknet|ekrishimarukatte|mandiprices|apmc|karnataka\.gov\.in)/i;
const SKIP_DOMAIN_RE = /(facebook|youtube|instagram|twitter|x\.com|whatsapp)/i;

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Reject junk "crops" that are really markets, table headers or prices. */
const JUNK_CROP_RE = /(apmc|mandi|sandhai|market|commodity|price|quintal|rupee|\brs\b|arrivals)/i;
function isPlausibleCrop(name: string): boolean {
  if (!name || name.length < 3 || name.length > 40) return false;
  if (JUNK_CROP_RE.test(name)) return false;
  if (/\d/.test(name)) return false;
  return /^[A-Za-z][A-Za-z ()\-&.]*$/.test(name);
}

/**
 * Web snippets are noisy (per-KG vs per-quintal, copra vs raw coconut...).
 * Keep only rows inside a generous sanity band around the crop's known
 * ₹/quintal range so one bad source cannot skew the whole board.
 */
function withinSanityBand(crop: string, modal: number): boolean {
  const range = BASE_PRICES[crop];
  if (!range) {
    // Untracked crop: no per-crop band, so apply a broad global sanity
    // window. No legitimate mandi commodity trades below ~₹100/quintal
    // (guards against per-kg figures mis-extracted as per-quintal).
    return modal >= 100 && modal <= 500000;
  }
  return modal >= range.low * 0.25 && modal <= range.high * 3;
}

/** One web_search call with a single 429 retry (the search API rate-limits bursts). */
async function searchOnce(
  zai: Awaited<ReturnType<typeof ZAI.create>>,
  query: string,
  num: number,
  recencyDays: number
): Promise<SearchResult[]> {
  const run = () =>
    zai.functions.invoke("web_search", { query, num, recency_days: recencyDays }) as Promise<
      SearchResult[]
    >;
  try {
    return (await run()) ?? [];
  } catch (err) {
    if (String((err as Error).message ?? "").includes("429")) {
      await sleep(4200);
      try {
        return (await run()) ?? [];
      } catch {
        return [];
      }
    }
    return [];
  }
}

/** Sequential searches with a small gap - avoids the 429 rate limit. */
async function searchSequential(
  zai: Awaited<ReturnType<typeof ZAI.create>>,
  queries: { q: string; recency_days: number }[],
  num = 8,
  gapMs = 1200
): Promise<SearchResult[]> {
  const results: SearchResult[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < queries.length; i++) {
    if (i > 0) await sleep(gapMs);
    const found = await searchOnce(zai, queries[i].q, num, queries[i].recency_days);
    for (const r of found) {
      if (!r?.url || !r?.snippet) continue;
      if (seen.has(r.url)) continue;
      seen.add(r.url);
      results.push({
        url: r.url,
        name: String(r.name ?? "").slice(0, 200),
        snippet: String(r.snippet).slice(0, 700),
      });
    }
  }
  return results;
}

async function searchAll(zai: Awaited<ReturnType<typeof ZAI.create>>): Promise<SearchResult[]> {
  return searchSequential(zai, DIGEST_QUERIES, 8, 1200);
}

/** Read 1-2 promising price-listing pages for full commodity tables. */
async function readTopPages(zai: Awaited<ReturnType<typeof ZAI.create>>, results: SearchResult[]): Promise<string[]> {
  const candidates = results
    .filter((r) => READABLE_DOMAIN_RE.test(r.url) && !SKIP_DOMAIN_RE.test(r.url))
    .slice(0, 2);
  const pages: string[] = [];
  const reads = await Promise.allSettled(
    candidates.map(async (c) => {
      const res = (await zai.functions.invoke("page_reader", { url: c.url })) as {
        data?: { html?: string };
      };
      const text = htmlToText(String(res?.data?.html ?? ""));
      return text.length > 400 ? `PAGE READ FROM ${c.url}:\n${text.slice(0, 9000)}` : "";
    })
  );
  for (const r of reads) {
    if (r.status === "fulfilled" && r.value) pages.push(r.value);
  }
  return pages;
}

async function extractRowsWithLLM(
  zai: Awaited<ReturnType<typeof ZAI.create>>,
  blocks: string[],
  focusNote: string | null
): Promise<DigestRow[]> {
  const prompt = [
    "You are a price extractor for an Indian farming app (Karnataka mandis/APMC).",
    "From the search results and page extracts below, extract CURRENT commodity prices.",
    "Rules:",
    "- Use ONLY numbers explicitly present in the text. Do NOT invent prices.",
    "- Convert everything to rupees per QUINTAL (if a price is per 1 KG, multiply by 100).",
    "- Extract EVERY distinct commodity you can find that has a price (tomato, onion, potato, paddy, wheat, maize, ragi, jowar, groundnut, cotton, chilli, tur/pigeon pea, soybean, sunflower, coconut, arecanut, banana, mango, grapes, green chilli and any others).",
    "- modal price (typical/average) is required; min/max optional.",
    "- market: prefer the APMC/mandi name; if unknown use \"Karnataka mandi\". district if mentioned, else \"Karnataka\".",
    "- date: YYYY-MM-DD if present in the text, else null.",
    "- source_url: the URL the numbers came from (use the given URL/URL: line).",
    focusNote ? `- IMPORTANT: prioritise these crops: ${focusNote}.` : "",
    "Reply with ONLY a JSON array (up to 60 rows), no markdown:",
    '[{"crop":"Tomato","market":"Kolar APMC","district":"Kolar","min":300,"max":3330,"modal":1240,"date":"2026-12-02","source_url":"https://..."}]',
    "",
    ...blocks,
  ]
    .filter(Boolean)
    .join("\n");

  const completion = await zai.chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    thinking: { type: "disabled" },
  });
  const data = completion as { choices?: Array<{ message?: { content?: string } }> };
  const text = (data?.choices?.[0]?.message?.content ?? "").trim();
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end <= start) throw new Error("web_digest_bad_json");
  const parsed = JSON.parse(text.slice(start, end + 1)) as DigestRow[];
  if (!Array.isArray(parsed)) throw new Error("web_digest_bad_json");
  return parsed;
}

function digestRowsToInputs(parsed: DigestRow[], fallbackUrlDomain: string): PriceRowInput[] {
  const rows: PriceRowInput[] = [];
  for (const r of parsed.slice(0, MAX_DIGEST_ROWS)) {
    const modal = Number(r.modal);
    const min = Number(r.min);
    const max = Number(r.max);
    if (!r.crop || !Number.isFinite(modal) || modal <= 0) continue;
    const crop = canonicalCrop(String(r.crop));
    if (!crop || !isPlausibleCrop(crop)) continue;
    if (!withinSanityBand(crop, modal)) continue;
    const host =
      String(r.source_url ?? "").replace(/^https?:\/\/(www\.)?/, "").split("/")[0] ||
      fallbackUrlDomain ||
      "web";
    rows.push({
      crop,
      market: String(r.market ?? "Karnataka mandi").trim().slice(0, 120) || "Karnataka mandi",
      district: String(r.district ?? "Karnataka").trim().slice(0, 80) || "Karnataka",
      state: "Karnataka",
      min: Number.isFinite(min) && min > 0 ? Math.round(min) : Math.round(modal * 0.92),
      max: Number.isFinite(max) && max > 0 ? Math.round(max) : Math.round(modal * 1.08),
      modal: Math.round(modal),
      unit: "₹/quintal",
      priceDate: r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : istDate(-1),
      source: `Web digest (${host})`,
    });
  }
  return rows;
}

async function fetchFromWebDigest(): Promise<PriceRowInput[]> {
  const zai = await ZAI.create();
  const results = await searchAll(zai);
  if (results.length === 0) throw new Error("web_digest_no_results");

  const pages = await readTopPages(zai, results);

  const blocks = [
    ...results.slice(0, 16).map(
      (r, i) => `[${i + 1}] TITLE: ${r.name}\nURL: ${r.url}\nSNIPPET: ${r.snippet}`
    ),
    ...pages.map((p) => `---\n${p}`),
  ];

  const parsed = await extractRowsWithLLM(zai, blocks, null);
  const rows = digestRowsToInputs(parsed, "web");
  if (rows.length === 0) throw new Error("web_digest_no_usable_rows");
  return rows;
}

/* --------------------------- source 4: gap filling -------------------------- */

/**
 * Targeted searches for canonical crops the digest missed, so the crop
 * dropdown always has broad variety. Capped to keep sync time bounded.
 */
async function fetchGapFillCrops(zai: Awaited<ReturnType<typeof ZAI.create>>, missing: string[]): Promise<PriceRowInput[]> {
  const targets = missing.slice(0, MAX_GAP_FILL_CROPS);
  if (targets.length === 0) return [];

  const blocks: string[] = [];
  let idx = 1;
  for (let i = 0; i < targets.length; i++) {
    // staggered, one crop at a time - avoids the search rate limit
    if (i > 0) await sleep(900);
    const found = await searchOnce(
      zai,
      `${targets[i]} price today Karnataka APMC mandi rupees per quintal`,
      6,
      6
    );
    for (const r of found) {
      if (!r?.url || !r?.snippet) continue;
      blocks.push(
        `[${idx++}] CROP FOCUS: ${targets[i]}\nURL: ${r.url}\nTITLE: ${r.name}\nSNIPPET: ${r.snippet}`
      );
    }
  }
  if (blocks.length === 0) return [];

  const parsed = await extractRowsWithLLM(zai, blocks, targets.join(", "));
  return digestRowsToInputs(parsed, "web").filter((r) => targets.includes(r.crop));
}

/* ------------------------------ sync control ------------------------------ */

export async function getLastPriceSync(): Promise<{ lastSyncAt: Date; lastStatus: string; lastResult: string } | null> {
  try {
    const st = await db.syncState.findUnique({ where: { key: SYNC_STATE_KEY } });
    if (!st) return null;
    return { lastSyncAt: st.lastSyncAt, lastStatus: st.lastStatus, lastResult: st.lastResult };
  } catch {
    return null;
  }
}

/**
 * True when a fresh sync is needed. A successful sync keeps the store
 * "fresh" for STALE_AFTER_MS; a failed sync is retried sooner (10-minute
 * backoff) so live data recovers quickly without hammering the sources.
 */
export async function isPriceSyncStale(): Promise<boolean> {
  const st = await getLastPriceSync();
  if (!st) return true;
  const age = Date.now() - st.lastSyncAt.getTime();
  if (st.lastStatus === "ok") return age > STALE_AFTER_MS;
  return age > RETRY_AFTER_FAIL_MS;
}

async function recordSyncState(summary: SyncSummary): Promise<void> {
  try {
    await db.syncState.upsert({
      where: { key: SYNC_STATE_KEY },
      create: {
        key: SYNC_STATE_KEY,
        lastSyncAt: new Date(),
        lastStatus: summary.status,
        lastResult: summary.message,
      },
      update: {
        lastSyncAt: new Date(),
        lastStatus: summary.status,
        lastResult: summary.message,
      },
    });
  } catch {
    // bookkeeping is best-effort
  }
}

/** Crops of the 20 tracked ones with no rows stored yet (any date). */
async function cropsMissingFromStore(): Promise<string[]> {
  const stored = await db.priceRecord.findMany({ distinct: ["crop"], select: { crop: true } }).catch(() => []);
  const have = new Set(stored.map((r) => r.crop));
  return Object.keys(BASE_PRICES).filter((c) => !have.has(c));
}

/**
 * Run one price sync cycle. `force` bypasses the staleness gate.
 *
 * Source chain (first success wins): AGMARKNET direct + proxy need
 * DATA_GOV_API_KEY - when the key is missing those two are simply skipped
 * and the keyless "Web live digest" source still runs, so the app ALWAYS
 * has a live path for daily-updated mandi prices.
 */
export async function syncMarketPrices(force = false): Promise<SyncSummary> {
  const apiKey = process.env.DATA_GOV_API_KEY ?? "";
  const at = new Date().toISOString();

  if (!force) {
    const st = await getLastPriceSync();
    if (st && st.lastStatus === "ok" && Date.now() - st.lastSyncAt.getTime() < STALE_AFTER_MS) {
      return {
        status: "ok",
        source: "cached",
        inserted: 0,
        priceDate: null,
        message: `Recent sync already ran at ${st.lastSyncAt.toISOString()}`,
        at,
      };
    }
  }

  const sources: Array<[string, () => Promise<PriceRowInput[]>]> = [];
  if (apiKey) {
    sources.push(["AGMARKNET (data.gov.in)", () => fetchFromDataGovDirect(apiKey)]);
    sources.push(["AGMARKNET (via proxy)", () => fetchFromDataGovViaProxy(apiKey)]);
  }
  sources.push(["Web live digest", () => fetchFromWebDigest()]);

  let lastError = "no source succeeded";
  for (const [name, loader] of sources) {
    try {
      const rows = await loader();
      if (rows.length === 0) {
        lastError = `${name}: 0 usable rows`;
        continue;
      }
      let inserted = await storeRows(rows);
      const dates = rows.map(r => r.priceDate).sort();
      let priceDate = dates[dates.length - 1] ?? null;

      // Gap-fill: important crops still missing from the store get targeted
      // searches so the app shows a wide variety of crops with live prices.
      try {
        const missing = await cropsMissingFromStore();
        if (missing.length > 0) {
          const zai = await ZAI.create();
          const fillRows = await fetchGapFillCrops(zai, missing);
          if (fillRows.length > 0) {
            inserted += await storeRows(fillRows);
            const fd = fillRows.map(r => r.priceDate).sort();
            priceDate = [priceDate, fd[fd.length - 1]].filter(Boolean).sort().pop() ?? priceDate;
          }
        }
      } catch (fillErr) {
        console.error("[price-sync] gap fill failed:", (fillErr as Error).message);
      }

      const coverage = await db.priceRecord
        .findMany({ distinct: ["crop"], select: { crop: true } })
        .catch(() => [] as { crop: string }[]);

      const summary: SyncSummary = {
        status: "ok",
        source: name,
        inserted,
        priceDate,
        message: `${name}: stored ${inserted} price rows${priceDate ? ` (latest ${priceDate})` : ""}; now covering ${coverage.length} crops`,
        at,
      };
      await recordSyncState(summary);
      return summary;
    } catch (err) {
      lastError = `${name}: ${(err as Error).message}`;
    }
  }

  const summary: SyncSummary = {
    status: "failed",
    source: "none",
    inserted: 0,
    priceDate: null,
    message: `All price sources failed - ${lastError}`,
    at,
  };
  await recordSyncState(summary);
  return summary;
}
