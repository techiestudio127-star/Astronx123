/**
 * GET /api/market/prices?crop=Tomato&district=Kolar&lang=en
 * POST -> force a live AGMARKNET sync (see /api/market/sync).
 *
 * Prices are served from the local PriceRecord store, which the sync engine
 * (src/lib/price-sync.ts) fills automatically every hour from AGMARKNET
 * (data.gov.in, needs DATA_GOV_API_KEY) - so today's + previous days' prices
 * accumulate into a permanent history.
 *
 * When live data has never been reachable for a crop, a clearly-labelled
 * reference estimate is returned instead (never faked as "live").
 */
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { BASE_PRICES, isStalePriceDate, type Lang } from "@/lib/market-demo";
import { demoMarketData } from "@/lib/market-demo";
import { getLastPriceSync, isPriceSyncStale, syncMarketPrices } from "@/lib/price-sync";
import { currentFarmer } from "@/lib/auth";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 5 * 60 * 1000;

const cache = new Map<string, { data: MarketPricesPayload; ts: number }>();

interface PriceRow {
  crop: string;
  market: string;
  district: string;
  min: number;
  max: number;
  modal: number;
  unit: string;
  priceDate?: string;
  source?: string;
}

interface MarketPricesPayload {
  source: string;
  fetchedAt: string;
  priceDate: string;
  isLive: boolean;
  /** true when live-sourced rows exist but the latest price date is old */
  stale: boolean;
  note: Record<Lang, string>;
  prices: PriceRow[];
  history: { date: string; modal: number }[];
  crops: string[];
  sync: {
    lastSyncAt: string | null;
    lastStatus: string;
    lastResult: string;
  } | null;
}

const NOTES = {
  cropNotFound: {
    en: "We do not have price data for this crop yet. Pick a crop from the list - new crops are added automatically as live data arrives.",
    kn: "ಈ ಬೆಳೆಗೆ ಇನ್ನೂ ಬೆಲೆ ದತ್ತಾಂಶ ಇಲ್ಲ. ಪಟ್ಟಿಯಿಂದ ಒಂದು ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡಿ - ನೇರ ದತ್ತಾಂಶ ಬಂದಂತೆ ಹೊಸ ಬೆಳೆಗಳು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸೇರ್ಪಡೆಯಾಗುತ್ತವೆ.",
    hi: "इस फसल का भाव डेटा अभी उपलब्ध नहीं है। सूची से कोई फसल चुनें - लाइव डेटा आने पर नई फसलें अपने आप जुड़ती हैं।",
  },
  live: {
    en: "Live mandi prices from AGMARKNET (data.gov.in). Prices are added automatically every day.",
    kn: "AGMARKNET (data.gov.in) ನಿಂದ ನೇರ ಮಂಡಿ ಬೆಲೆಗಳು. ಪ್ರತಿ ದಿನ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಹೊಸ ಬೆಲೆಗಳು ಸೇರ್ಪಡೆಯಾಗುತ್ತವೆ.",
    hi: "AGMARKNET (data.gov.in) से लाइव मंडी भाव। नए भाव रोज़ अपने आप जुड़ते हैं।",
  },
  reference: {
    en: "Live AGMARKNET data is not reachable right now - showing reference estimates for this crop. The app retries automatically every hour and adds new mandi prices daily once the source is reachable.",
    kn: "ಈಗ AGMARKNET ನೇರ ದತ್ತಾಂಶ ಸಿಗುತ್ತಿಲ್ಲ - ಈ ಬೆಳೆಗೆ ಉಲ್ಲೇಖ ಅಂದಾಜು ಬೆಲೆಗಳು ತೋರಿಸಲಾಗಿದೆ. ಪ್ರತಿ ಗಂಟೆಗೆ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪುನಃ ಪ್ರಯತ್ನಿಸಲಾಗುತ್ತದೆ; ಮೂಲ ಸಿಗಿದ ತಕ್ಷಣ ಪ್ರತಿ ದಿನ ಹೊಸ ಮಂಡಿ ಬೆಲೆಗಳು ಸೇರ್ಪಡೆಯಾಗುತ್ತವೆ.",
    hi: "अभी AGMARKNET लाइव डेटा उपलब्ध नहीं है - इस फसल के लिए संदर्भ अनुमान दिखाए जा रहे हैं। ऐप हर घंटे अपने आप फिर कोशिश करता है और स्रोत मिलते ही रोज़ नए मंडी भाव जुड़ते हैं।",
  },
  stale: {
    en: "Live mandi prices from AGMARKNET - the latest available price date is shown above. The live source is slow right now, so the app keeps retrying automatically every hour.",
    kn: "AGMARKNET ನಿಂದ ನೇರ ಮಂಡಿ ಬೆಲೆಗಳು - ಲಭ್ಯವಿರುವ ಕೊನೆಯ ಬೆಲೆ ದಿನಾಂಕ ಮೇಲೆ ತೋರಿಸಲಾಗಿದೆ. ನೇರ ಮೂಲ ಈಗ ನಿಧಾನವಾಗಿದೆ, ಆದ್ದರಿಂದ ಪ್ರತಿ ಗಂಟೆಗೆ ಸ್ವಯಂ ಪುನಃ ಪ್ರಯತ್ನಿಸಲಾಗುತ್ತದೆ.",
    hi: "AGMARKNET से लाइव मंडी भाव - उपलब्ध नवीनतम भाव तिथि ऊपर दिखाई गई है। लाइव स्रोत अभी धीमा है, इसलिए ऐप हर घंटे अपने आप पुनः प्रयास करता है।",
  },
} as const;

/**
 * Resolve the requested crop name against BOTH the canonical base list and
 * every crop the live sync has stored. Never silently swaps one crop's data
 * for another's: when the name cannot refer to any known crop at all, null
 * is returned and the API answers with an honest "no data" payload.
 */
async function resolveCrop(param: string): Promise<string | null> {
  const p = param.trim().toLowerCase();
  if (!p) return "Tomato"; // deliberate default crop for an empty request
  let stored: string[] = [];
  try {
    const rows = await db.priceRecord.findMany({ distinct: ["crop"], select: { crop: true } });
    stored = rows.map((r) => r.crop);
  } catch {
    /* db unavailable -> resolve against the base list only */
  }
  const crops = Array.from(new Set([...Object.keys(BASE_PRICES), ...stored]));
  const exact = crops.find((c) => c.toLowerCase() === p);
  if (exact) return exact;
  const partial = crops.find((c) => c.toLowerCase().includes(p));
  return partial ?? null;
}

/** Latest price date present in the store (optionally for one crop). */
async function latestPriceDate(crop?: string): Promise<string | null> {
  const rows = await db.priceRecord.findMany({
    where: crop ? { crop } : {},
    orderBy: { priceDate: "desc" },
    take: 1,
    select: { priceDate: true },
  });
  return rows[0]?.priceDate ?? null;
}

function buildPayload(
  crop: string,
  district: string,
  lang: Lang,
  rows: PriceRow[],
  history: { date: string; modal: number }[],
  priceDate: string,
  isLive: boolean,
  crops: string[],
  sync: MarketPricesPayload["sync"]
): MarketPricesPayload {
  // dominant source across the returned rows (AGMARKNET, Web digest, ...)
  const counts = new Map<string, number>();
  for (const r of rows) {
    const src = (r.source ?? "AGMARKNET").trim();
    if (!src) continue;
    counts.set(src, (counts.get(src) ?? 0) + 1);
  }
  const dominant =
    [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "AGMARKNET (data.gov.in)";
  const stale = isLive && isStalePriceDate(priceDate);
  return {
    source: isLive ? dominant : "reference",
    fetchedAt: new Date().toISOString(),
    priceDate,
    isLive,
    stale,
    note: isLive ? (stale ? NOTES.stale : NOTES.live) : NOTES.reference,
    prices: rows,
    history,
    crops,
    sync,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cropParam = url.searchParams.get("crop") ?? "";
  const districtParam = (url.searchParams.get("district") ?? "").trim();
  const langRaw = (url.searchParams.get("lang") ?? "en").trim().toLowerCase();
  const lang: Lang = langRaw === "kn" || langRaw === "hi" ? (langRaw as Lang) : "en";

  const crop = await resolveCrop(cropParam);

  // Unknown crop: answer honestly instead of silently serving another crop.
  if (!crop) {
    const cropListRows = await db.priceRecord
      .findMany({ distinct: ["crop"], select: { crop: true } })
      .catch(() => [] as { crop: string }[]);
    const crops = Array.from(
      new Set([...Object.keys(BASE_PRICES), ...cropListRows.map(r => r.crop)])
    ).sort();
    const syncInfo = await getLastPriceSync().catch(() => null);
    const payload: MarketPricesPayload = {
      source: "none",
      fetchedAt: new Date().toISOString(),
      priceDate: "",
      isLive: false,
      stale: false,
      note: NOTES.cropNotFound,
      prices: [],
      history: [],
      crops,
      sync: syncInfo
        ? {
            lastSyncAt: syncInfo.lastSyncAt.toISOString(),
            lastStatus: syncInfo.lastStatus,
            lastResult: syncInfo.lastResult,
          }
        : null,
    };
    return NextResponse.json(payload);
  }

  const cacheKey = `${crop}|${districtParam.toLowerCase()}|${lang}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return NextResponse.json(hit.data);
  }

  // Kick an automatic background sync when data is stale (never blocks the read).
  const stale = await isPriceSyncStale().catch(() => false);
  let backgroundSynced = false;
  if (stale) {
    backgroundSynced = true;
    void syncMarketPrices(false).catch(() => undefined);
  }

  let payload: MarketPricesPayload | null = null;
  try {
    const districtFilter = districtParam.toLowerCase();
    const priceDate = await latestPriceDate(crop);

    if (priceDate) {
      // rows for the crop on the latest stored date (+1 day tolerance window)
      const rows = await db.priceRecord.findMany({
        where: { crop, district: districtFilter ? { contains: districtFilter } : undefined },
        orderBy: [{ priceDate: "desc" }, { modal: "desc" }],
        take: 400,
      });
      const latestRows = rows.filter(r => r.priceDate === priceDate);

      // history: district-averaged modal per stored date
      const perDate = new Map<string, { sum: number; n: number }>();
      for (const r of rows) {
        const cur = perDate.get(r.priceDate) ?? { sum: 0, n: 0 };
        cur.sum += r.modal;
        cur.n += 1;
        perDate.set(r.priceDate, cur);
      }
      let history = Array.from(perDate.entries())
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([date, v]) => ({ date, modal: Math.round(v.sum / v.n) }));

      // NOTE: no synthetic days are ever mixed into a live chart - the trend
      // shows only genuinely stored observations, so the farmer never sees
      // reference estimates disguised as live data.

      const cropListRows = await db.priceRecord.findMany({
        distinct: ["crop"],
        select: { crop: true },
      });
      const dbCrops = cropListRows.map(r => r.crop);
      const crops = Array.from(new Set([...Object.keys(BASE_PRICES), ...dbCrops])).sort();

      const syncInfo = await getLastPriceSync();
      payload = buildPayload(
        crop,
        districtParam,
        lang,
        latestRows.map(r => ({
          crop: r.crop,
          market: r.market,
          district: r.district,
          min: r.min,
          max: r.max,
          modal: r.modal,
          unit: r.unit,
          priceDate: r.priceDate,
          source: r.source,
        })),
        history,
        priceDate,
        true,
        crops,
        syncInfo
          ? {
              lastSyncAt: syncInfo.lastSyncAt.toISOString(),
              lastStatus: syncInfo.lastStatus,
              lastResult: syncInfo.lastResult,
            }
          : null
      );
    }
  } catch (err) {
    console.error("GET /api/market/prices db read failed:", err);
  }

  // No live data in the store (sync never succeeded for this crop) ->
  // serve a clearly-labelled reference estimate.
  if (!payload || payload.prices.length === 0) {
    const data = demoMarketData(crop, districtParam || null);
    const cropListRows = await db.priceRecord
      .findMany({ distinct: ["crop"], select: { crop: true } })
      .catch(() => [] as { crop: string }[]);
    const crops = Array.from(
      new Set([...Object.keys(BASE_PRICES), ...cropListRows.map(r => r.crop)])
    ).sort();
    const syncInfo = await getLastPriceSync().catch(() => null);
    payload = buildPayload(
      crop,
      districtParam,
      lang,
      data.rows,
      data.history,
      data.priceDate,
      false,
      crops,
      syncInfo
        ? {
            lastSyncAt: syncInfo.lastSyncAt.toISOString(),
            lastStatus: syncInfo.lastStatus,
            lastResult: syncInfo.lastResult,
          }
        : null
    );
  }

  cache.set(cacheKey, { data: payload, ts: Date.now() });
  return NextResponse.json({ ...payload, backgroundSynced });
}

export async function POST(request: NextRequest) {
  // Force-sync triggers web searches + LLM calls: require a logged-in farmer.
  const farmer = await currentFarmer(request).catch(() => null);
  if (!farmer) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const summary = await syncMarketPrices(true);
  cache.clear(); // next read re-serves fresh store contents
  return NextResponse.json({ ok: summary.status !== "failed", summary });
}
