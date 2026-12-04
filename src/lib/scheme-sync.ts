/**
 * KrishiMitra government-scheme sync engine (server-only).
 *
 * Seeds the Scheme table with a curated baseline on first run, then
 * daily discovers NEW farmer schemes / updates announced by central and
 * Karnataka governments using web search + LLM structuring, and appends
 * them to the store (deduped by slug). Previous schemes are kept forever.
 */
import "server-only";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { SCHEME_SEED, slugifyScheme, type SchemeSeed, type Trilingual } from "@/lib/scheme-seed";

const SYNC_STATE_KEY = "govt-schemes";
const STALE_AFTER_MS = 24 * 60 * 60 * 1000; // daily
const MAX_NEW_PER_SYNC = 5;
const MAX_CANDIDATES = 6;

/** Stopwords stripped before fuzzy name comparison. */
const NAME_STOPWORDS = new Set([
  "pm", "pradhan", "mantri", "yojana", "yojane", "scheme", "the", "a", "of", "for",
  "and", "in", "india", "indian", "government", "govt", "gov", "karnataka", "state",
  "samman", "nidhi", "mission", "abhiyan", "programme", "program", "plan", "new",
]);

function nameTokens(name: string): Set<string> {
  return new Set(
    name
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097F\u0C80-\u0CFF\s]/g, " ")
      .split(/\s+/)
      .filter(t => t.length > 1 && !NAME_STOPWORDS.has(t))
  );
}

/** True when two scheme names refer to the same programme (token overlap). */
function isSameScheme(a: string, b: string): boolean {
  const ta = nameTokens(a);
  const tb = nameTokens(b);
  if (ta.size === 0 || tb.size === 0) return false;
  let overlap = 0;
  for (const t of ta) if (tb.has(t)) overlap += 1;
  return overlap / Math.min(ta.size, tb.size) >= 0.5;
}

interface ParsedSection {
  eligibility?: Array<Record<string, string>>;
  benefits?: Array<Record<string, string>>;
  documents?: Array<Record<string, string>>;
  applySteps?: Array<Record<string, string>>;
}

interface ParsedScheme {
  name?: string;
  short?: string;
  level?: string;
  website?: string;
  source_url?: string;
  sections?: ParsedSection;
  confirmed?: boolean;
}

function safeTrilingual(arr: Array<Record<string, string>> | undefined, max = 6): Trilingual[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .slice(0, max)
    .map(item => ({
      en: String(item.en ?? "").trim().slice(0, 300),
      kn: String(item.kn ?? "").trim().slice(0, 300),
      hi: String(item.hi ?? "").trim().slice(0, 300),
    }))
    .filter(item => item.en.length > 0);
}

async function seedCuratedSchemes(): Promise<number> {
  let seeded = 0;
  for (const s of SCHEME_SEED) {
    try {
      await db.scheme.upsert({
        where: { slug: s.slug },
        create: {
          slug: s.slug,
          name: s.name,
          nameKn: s.nameKn,
          nameHi: s.nameHi,
          short: s.short,
          shortKn: s.shortKn,
          shortHi: s.shortHi,
          level: s.level,
          website: s.website,
          details: JSON.stringify(s.details),
          source: "curated",
          autoAdded: false,
        },
        update: {
          name: s.name,
          nameKn: s.nameKn,
          nameHi: s.nameHi,
          short: s.short,
          shortKn: s.shortKn,
          shortHi: s.shortHi,
          level: s.level,
          website: s.website,
          details: JSON.stringify(s.details),
        },
      });
      seeded += 1;
    } catch (err) {
      console.error(`Failed seeding scheme ${s.slug}:`, err);
    }
  }
  return seeded;
}

function monthName(d = new Date()): string {
  return d.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

async function discoverNewSchemeCandidates(): Promise<Array<{ title: string; url: string; snippet: string }>> {
  const zai = await ZAI.create();
  const month = monthName();
  const queries = [
    { query: `new scheme launched for farmers India ${month}`, num: 8, recency_days: 45 },
    { query: `Karnataka government new farmer scheme announcement ${month}`, num: 8, recency_days: 60 },
    { query: `new agriculture subsidy scheme farmers portal launch`, num: 8, recency_days: 45 },
  ];

  const seen = new Set<string>();
  const out: Array<{ title: string; url: string; snippet: string }> = [];
  for (const q of queries) {
    try {
      const results = (await zai.functions.invoke("web_search", q)) as Array<{
        url: string;
        name: string;
        snippet: string;
      }>;
      for (const r of results ?? []) {
        const url = String(r.url ?? "").trim();
        const title = String(r.name ?? "").trim();
        if (!url || !title) continue;
        // skip generic homepages / aggregators without a specific scheme path
        if (/\/(home|about|contact|login|category|tag)(\/|$)/i.test(url)) continue;
        const key = `${title.toLowerCase().slice(0, 60)}|${url}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ title, url, snippet: String(r.snippet ?? "").slice(0, 500) });
        if (out.length >= 12) return out;
      }
    } catch (err) {
      console.error("scheme discovery search failed for", q.query, (err as Error).message);
    }
  }
  return out;
}

async function structureScheme(
  zai: Awaited<ReturnType<typeof ZAI.create>>,
  cand: { title: string; url: string; snippet: string },
  knownNames: string[]
): Promise<SchemeSeed | null> {
  const prompt = [
    "You are a data extractor for an Indian farming app.",
    "From the search result below, extract the government scheme for farmers it announces (or updates).",
    "Rules:",
    "- Use ONLY information present in the result. If the result does not clearly describe a specific farmer scheme, reply with {\"confirmed\": false}.",
    "- If the result is about a scheme that is ALREADY in the app (see the list below, even if the name is spelled slightly differently), reply with {\"confirmed\": false}.",
    "- If the scheme is generic news with no scheme name, reply with {\"confirmed\": false}.",
    "- level: \"central\" if Government of India, \"karnataka\" if Karnataka state, else \"state\".",
    "- Write short, simple, farmer-friendly English. Translate each list item to Kannada (kn) and Hindi (hi).",
    `SCHEMES ALREADY IN THE APP: ${knownNames.slice(0, 40).join(" | ")}`,
    "Reply with ONLY a JSON object, no markdown:",
    '{"confirmed": true, "name": "...", "short": "...", "level": "central|karnataka|state", "website": "https://...", "sections": {"eligibility": [{"en":"","kn":"","hi":""}], "benefits": [{"en":"","kn":"","hi":""}], "documents": [{"en":"","kn":"","hi":""}], "applySteps": [{"en":"","kn":"","hi":""}]}}',
    "",
    `TITLE: ${cand.title}`,
    `URL: ${cand.url}`,
    `SNIPPET: ${cand.snippet}`,
  ].join("\n");

  try {
    const completion = await zai.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      thinking: { type: "disabled" },
    });
    const data = completion as { choices?: Array<{ message?: { content?: string } }> };
    const text = (data?.choices?.[0]?.message?.content ?? "").trim();
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    const parsed = JSON.parse(text.slice(start, end + 1).replace(/&quot;/g, '"')) as ParsedScheme;
    if (!parsed.confirmed || !parsed.name) return null;

    const slug = slugifyScheme(parsed.name);
    if (!slug) return null;
    // fuzzy guard: skip if the extracted name matches any existing scheme
    for (const known of knownNames) {
      if (isSameScheme(known, parsed.name)) return null;
    }

    const sec = parsed.sections ?? {};
    const eligibility = safeTrilingual(sec.eligibility, 5);
    const benefits = safeTrilingual(sec.benefits, 6);
    if (benefits.length === 0 && eligibility.length === 0) return null;

    return {
      slug,
      name: parsed.name.trim().slice(0, 140),
      nameKn: "",
      nameHi: "",
      short: (parsed.short ?? `${cand.title} - announced by government sources`).trim().slice(0, 400),
      shortKn: "",
      shortHi: "",
      level: parsed.level === "karnataka" ? "karnataka" : parsed.level === "state" ? "state" : "central",
      website: /^https?:\/\//.test(String(parsed.website ?? "")) ? String(parsed.website) : cand.url,
      details: {
        eligibility,
        benefits,
        documents: safeTrilingual(sec.documents, 5),
        applySteps: safeTrilingual(sec.applySteps, 6),
      },
    };
  } catch (err) {
    console.error("structureScheme failed:", (err as Error).message);
    return null;
  }
}

async function storeSyncState(status: string, message: string): Promise<void> {
  try {
    await db.syncState.upsert({
      where: { key: SYNC_STATE_KEY },
      create: { key: SYNC_STATE_KEY, lastSyncAt: new Date(), lastStatus: status, lastResult: message },
      update: { lastSyncAt: new Date(), lastStatus: status, lastResult: message },
    });
  } catch {
    // best-effort
  }
}

export async function getLastSchemeSync(): Promise<{ lastSyncAt: Date; lastStatus: string; lastResult: string } | null> {
  try {
    const st = await db.syncState.findUnique({ where: { key: SYNC_STATE_KEY } });
    if (!st) return null;
    return { lastSyncAt: st.lastSyncAt, lastStatus: st.lastStatus, lastResult: st.lastResult };
  } catch {
    return null;
  }
}

export async function isSchemeSyncStale(): Promise<boolean> {
  const st = await getLastSchemeSync();
  if (!st) return true;
  return Date.now() - st.lastSyncAt.getTime() > STALE_AFTER_MS;
}

/** Run one scheme sync cycle (seed + daily discovery). */
export async function syncSchemes(force = false): Promise<{ added: number; seeded: number; message: string }> {
  if (!force) {
    const st = await getLastSchemeSync();
    if (st && Date.now() - st.lastSyncAt.getTime() < STALE_AFTER_MS) {
      return { added: 0, seeded: 0, message: `Recent sync already ran at ${st.lastSyncAt.toISOString()}` };
    }
  }

  const schemeCount = await db.scheme.count().catch(() => 0);
  const seeded = schemeCount === 0 ? await seedCuratedSchemes() : 0;

  let added = 0;
  try {
    const existing = await db.scheme.findMany({ select: { slug: true, name: true } });
    const existingSlugs = new Set(existing.map(s => s.slug));
    const knownNames = existing.map(s => s.name);
    const candidates = (await discoverNewSchemeCandidates()).slice(0, MAX_CANDIDATES);

    if (candidates.length > 0) {
      const zai = await ZAI.create();
      // Structure candidates one at a time with a small gap - parallel LLM
      // calls to the same endpoint trip the 429 rate limit and lose candidates.
      for (const cand of candidates) {
        if (added >= MAX_NEW_PER_SYNC) break;
        const scheme = await structureScheme(zai, cand, knownNames);
        if (!scheme) continue;
        if (existingSlugs.has(scheme.slug)) continue;
        // name-level fuzzy guard against duplicates inside one run
        if (knownNames.some(k => isSameScheme(k, scheme.name))) continue;
        try {
          await db.scheme.create({
            data: {
              slug: scheme.slug,
              name: scheme.name,
              nameKn: scheme.nameKn,
              nameHi: scheme.nameHi,
              short: scheme.short,
              shortKn: scheme.shortKn,
              shortHi: scheme.shortHi,
              level: scheme.level,
              website: scheme.website,
              details: JSON.stringify(scheme.details),
              source: "web",
              sourceUrl: candidates.find(c => c.url === scheme.website)?.url ?? scheme.website.slice(0, 400),
              autoAdded: true,
            },
          });
          existingSlugs.add(scheme.slug);
          knownNames.push(scheme.name);
          added += 1;
        } catch (err) {
          console.error(`Failed to store scheme ${scheme.slug}:`, (err as Error).message);
        }
        await new Promise(r => setTimeout(r, 1200));
      }
    }

    const message = `Curated: ${seeded} seeded. Daily discovery: ${added} new scheme(s) added from ${candidates.length} candidates.`;
    await storeSyncState("ok", message);
    return { added, seeded, message };
  } catch (err) {
    const message = `Scheme sync partially failed: ${(err as Error).message}`;
    await storeSyncState("partial", message);
    return { added, seeded, message };
  }
}
