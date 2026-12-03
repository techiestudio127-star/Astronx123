/**
 * GET /api/market/prices?crop=Tomato&district=Kolar&lang=en
 *
 * Data priority:
 *   1. DB-synced AGMARKNET records (real data accumulated by the daily sync)
 *   2. Live data.gov.in fetch (when DATA_GOV_API_KEY is set and reachable)
 *      - successful live rows are also stored into the DB
 *   3. Clearly-labelled demo data (fallback)
 *
 * History comes from the DB across all synced dates, so "today + previous
 * days" grow automatically. 15-minute module-level cache.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fetchAgmarknetKarnataka } from "@/lib/agmarknet";
import {
  BASE_PRICES,
  DEMO_NOTE,
  LIVE_NOTE,
  demoMarketData,
  istDate,
  type Lang,
} from "@/lib/market-demo";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 15 * 60 * 1000;

const cache = new Map<string, { data: MarketPricesPayload; ts: number }>();

interface PriceRow {
  crop: string;
  market: string;
  district: string;
  min: number;
  max: number;
  modal: number;
  unit: string;
}

interface MarketPricesPayload {
  source: string;
  fetchedAt: string;
  priceDate: string;
  isLive: boolean;
  note: string;
  prices: PriceRow[];
  history: { date: string; modal: number }[];
  crops: string[];
}

/** Store fetched live rows into the DB (best-effort, never blocks the reply). */
async function persistRows(rows: Awaited<ReturnType<typeof fetchAgmarknetKarnataka>>["rows"]) {
  if (rows.length === 0) return;
  try {
    for (const r of rows.slice(0, 600)) {
      try {
        await db.marketPriceRecord.upsert({
          where: {
            commodity_market_priceDate: {
              commodity: r.commodity,
              market: r.market,
              priceDate: r.priceDate,
            },
          },
          create: {
            commodity: r.commodity,
            market: r.market,
            district: r.district,
            state: r.state,
            minPrice: r.min,
            maxPrice: r.max,
            modalPrice: r.modal,
            unit: r.unit,
            priceDate: r.priceDate,
            source: "AGMARKNET",
          },
          update: {
            minPrice: r.min,
            maxPrice: r.max,
            modalPrice: r.modal,
            district: r.district,
          },
        });
      } catch {
        /* skip individual bad rows */
      }
    }
  } catch (err) {
    console.error("market persist failed:", err);
  }
}

interface DbFilters {
  cropLc?: string;
  districtLc?: string;
}

async function fromDb(filters: DbFilters, lang: Lang): Promise<MarketPricesPayload | null> {
  try {
    const where: Record<string, unknown> = {};
    if (filters.districtLc) where.district = { contains: filters.districtLc };

    const latest = await db.marketPriceRecord.findFirst({
      where,
      orderBy: { priceDate: "desc" },
    });
    if (!latest) return null;

    // Rows for the latest synced price date (today's / latest mandi snapshot)
    const latestRows = await db.marketPriceRecord.findMany({
      where: { ...where, priceDate: latest.priceDate },
      take: 400,
    });

    // Crop options across all synced dates (so new commodities appear automatically)
    const commodityRows = await db.marketPriceRecord.findMany({
      where,
      select: { commodity: true },
      distinct: ["commodity"],
      take: 300,
    });
    const crops = commodityRows.map((c) => c.commodity).sort();

    const cropLc = filters.cropLc ?? "";
    const matched = latestRows.filter((r) => {
      const c = r.commodity.toLowerCase();
      return !cropLc || c === cropLc || c.includes(cropLc);
    });

    // History: district-averaged modal price per date for the matched crop
    const historyRows = await db.marketPriceRecord.findMany({
      where: { ...where, ...(cropLc ? { commodity: { contains: cropLc } } : {}) },
      select: { priceDate: true, modalPrice: true },
      orderBy: { priceDate: "asc" },
      take: 5000,
    });
    const sums = new Map<string, { sum: number; n: number }>();
    for (const h of historyRows) {
      const cur = sums.get(h.priceDate) ?? { sum: 0, n: 0 };
      cur.sum += h.modalPrice;
      cur.n += 1;
      sums.set(h.priceDate, cur);
    }
    const history = Array.from(sums.entries())
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .slice(-30)
      .map(([date, v]) => ({ date, modal: Math.round(v.sum / v.n) }))
      .filter((h) => h.modal > 0);

    if (matched.length === 0 && history.length === 0) return null;

    const prices: PriceRow[] = matched.slice(0, 80).map((r) => ({
      crop: r.commodity,
      market: r.market,
      district: r.district,
      min: Math.round(r.minPrice),
      max: Math.round(r.maxPrice),
      modal: Math.round(r.modalPrice),
      unit: r.unit,
    }));

    return {
      source: "AGMARKNET (synced via data.gov.in)",
      fetchedAt: latest.fetchedAt.toISOString(),
      priceDate: latest.priceDate,
      isLive: true,
      note: LIVE_NOTE[lang],
      prices,
      history,
      crops,
    };
  } catch (err) {
    console.error("market DB read failed:", err);
    return null;
  }
}

function demoPayload(crop: string, district: string, lang: Lang): MarketPricesPayload {
  const data = demoMarketData(crop, district || null);
  return {
    source: "demo",
    fetchedAt: new Date().toISOString(),
    priceDate: data.priceDate,
    isLive: false,
    note: DEMO_NOTE[lang],
    prices: data.rows,
    history: data.history,
    crops: Object.keys(BASE_PRICES).sort(),
  };
}

function resolveCrop(param: string): string {
  const crops = Object.keys(BASE_PRICES);
  const p = param.trim().toLowerCase();
  if (!p) return "Tomato";
  const exact = crops.find(c => c.toLowerCase() === p);
  if (exact) return exact;
  const partial = crops.find(c => c.toLowerCase().includes(p));
  return partial ?? "Tomato";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cropParam = url.searchParams.get("crop") ?? "";
  const districtParam = (url.searchParams.get("district") ?? "").trim();
  const langRaw = (url.searchParams.get("lang") ?? "en").trim().toLowerCase();
  const lang: Lang = langRaw === "kn" || langRaw === "hi" ? (langRaw as Lang) : "en";

  const crop = resolveCrop(cropParam);
  const cacheKey = `${crop}|${districtParam.toLowerCase()}|${lang}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return NextResponse.json(hit.data);
  }

  const cropLc = crop.toLowerCase();
  const districtLc = districtParam.toLowerCase();

  // 1. Real data accumulated in the DB by the daily sync (or earlier live fetches)
  let payload = await fromDb({ cropLc, districtLc: districtLc || undefined }, lang);

  // 2. Live fetch when a key is configured (also stores rows into the DB)
  const apiKey = process.env.DATA_GOV_API_KEY;
  if (!payload && apiKey) {
    try {
      const live = await fetchAgmarknetKarnataka(apiKey);
      if (live.rows.length > 0) {
        void persistRows(live.rows);
        payload = await fromDb({ cropLc, districtLc: districtLc || undefined }, lang);
      }
    } catch {
      /* data.gov.in unreachable here - fall through to demo */
    }
  }

  // 3. Demo fallback (clearly labelled in the UI)
  if (!payload) payload = demoPayload(crop, districtParam, lang);

  cache.set(cacheKey, { data: payload, ts: Date.now() });
  return NextResponse.json(payload);
}
