/**
 * GET /api/market/markets?crops=Tomato,Ragi&lat=&lon=
 *
 * Crop-driven Nearby Markets ranking (no manual search):
 * - `crops`: comma-separated farmer crop names from the Farm Profile.
 * - `lat`/`lon`: optional farm coordinates for honest distance + tie-breaks.
 *
 * Ranking ("related demanding APMC at the top"):
 *   Group A - APMC yards that genuinely trade the farmer's crops:
 *             1) most live-demand records first (real PriceRecord rows for
 *                the matched crops at/near that market from the daily sync),
 *             2) then most matched crops,
 *             3) then nearest.
 *   Group B - non-APMC (Mandi/Procurement/FPO) trading the crops,
 *             then remaining markets (APMC first) by distance.
 *
 * Every market carries matchedCrops[], liveDemand[] and distanceKm so the
 * UI can explain WHY it ranks where it does. Nothing is faked: demand rows
 * come only from the real PriceRecord store filled by the daily sync.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { MARKETS, distanceKm } from "@/lib/karnataka";
import { canonicalizeCrop, matchMarketCrops, normalizePlace } from "@/lib/crop-match";

export const dynamic = "force-dynamic";

interface LiveDemandRow {
  crop: string;
  market: string;
  district: string;
  priceDate: string;
  modal: number;
  min: number;
  max: number;
  unit: string;
  source: string;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const latRaw = url.searchParams.get("lat");
  const lonRaw = url.searchParams.get("lon");
  const cropsRaw = url.searchParams.get("crops") ?? "";

  const lat = latRaw !== null ? Number(latRaw) : NaN;
  const lon = lonRaw !== null ? Number(lonRaw) : NaN;
  const hasPoint =
    Number.isFinite(lat) && Number.isFinite(lon) &&
    lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;

  const farmerCrops = cropsRaw
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 25);

  /* -------- live demand rows from the real PriceRecord store -------- */
  let demandRows: LiveDemandRow[] = [];
  if (farmerCrops.length > 0) {
    try {
      const canonical = Array.from(new Set(farmerCrops.map(canonicalizeCrop).filter(Boolean)));
      const latest = await db.priceRecord.findMany({
        where: { crop: { in: canonical } },
        orderBy: { priceDate: "desc" },
        take: 300,
        select: {
          crop: true, market: true, district: true, priceDate: true,
          modal: true, min: true, max: true, unit: true, source: true,
        },
      });
      // keep only rows on each crop's latest stored price date (current demand)
      const latestDatePerCrop = new Map<string, string>();
      for (const r of latest) {
        if (!latestDatePerCrop.has(r.crop)) latestDatePerCrop.set(r.crop, r.priceDate);
      }
      demandRows = latest.filter((r) => latestDatePerCrop.get(r.crop) === r.priceDate);
    } catch (err) {
      console.error("markets: demand lookup failed (continuing without):", err);
    }
  }

  /* ------- link demand rows to reference markets via place tokens ------- */
  // For each market, which crops have real recent price rows at/near it?
  const demandByMarket = new Map<string, LiveDemandRow[]>();
  for (const m of MARKETS) {
    const nameTokens = new Set(normalizePlace(m.name));
    for (const t of normalizePlace(m.address)) nameTokens.add(t);
    for (const t of normalizePlace(m.district)) nameTokens.add(t);
    const hits: LiveDemandRow[] = [];
    for (const r of demandRows) {
      const recTokens = [...normalizePlace(r.market), ...normalizePlace(r.district)];
      const overlap = recTokens.some((tk) =>
        [...nameTokens].some((nt) => nt === tk || (nt.length > 3 && tk.includes(nt)))
      );
      if (overlap) hits.push(r);
    }
    if (hits.length > 0) demandByMarket.set(m.id, hits);
  }

  /* ----------------------------- rank markets ----------------------------- */
  type Ranked = (typeof MARKETS[number]) & {
    distanceKm?: number;
    matchedCrops: string[];
    matchScore: number;
    liveDemand: LiveDemandRow[];
    rankGroup: "A" | "B" | "C";
  };

  let list: Ranked[] = MARKETS.map((m) => {
    const match = matchMarketCrops(farmerCrops, m.crops);
    return {
      ...m,
      distanceKm: hasPoint ? distanceKm(lat, lon, m.lat, m.lon) : undefined,
      matchedCrops: match.matchedCrops,
      matchScore: match.score,
      liveDemand: demandByMarket.get(m.id) ?? [],
      rankGroup: "C" as const,
    };
  });

  for (const m of list) {
    if (m.matchScore > 0) m.rankGroup = m.type === "APMC" ? "A" : "B";
  }

  const byDistance = (a: Ranked, b: Ranked) =>
    (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY);

  const demandWeight = (m: Ranked) =>
    m.liveDemand.reduce((sum, r) => sum + (r.modal > 0 ? 1 : 0.5), 0);

  list.sort((a, b) => {
    if (a.rankGroup !== b.rankGroup) return a.rankGroup === "A" ? -1 : b.rankGroup === "A" ? 1 : a.rankGroup === "B" ? -1 : 1;
    if (a.rankGroup === "A") {
      const d = demandWeight(b) - demandWeight(a);
      if (d !== 0) return d;
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return byDistance(a, b);
    }
    if (a.rankGroup === "B") {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return byDistance(a, b);
    }
    // Group C: APMC first (general guidance), then nearest
    if ((a.type === "APMC") !== (b.type === "APMC")) return a.type === "APMC" ? -1 : 1;
    return byDistance(a, b);
  });

  return NextResponse.json({
    markets: list.map((m) => ({
      id: m.id,
      name: m.name,
      district: m.district,
      type: m.type,
      lat: m.lat,
      lon: m.lon,
      address: m.address,
      crops: m.crops,
      distanceKm: m.distanceKm,
      matchedCrops: m.matchedCrops,
      matchScore: m.matchScore,
      rankGroup: m.rankGroup,
      liveDemand: m.liveDemand,
    })),
  });
}
