/**
 * GET /api/market/overview
 * One snapshot for EVERY tracked crop (20 canonical Karnataka crops plus any
 * extra crops found by the live sync), so the Market page can show the whole
 * mandi board at a glance:
 *   - latest average modal price (₹/quintal) across stored markets
 *   - change vs the previous stored day (absolute + %)
 *   - best (highest) market today
 *   - isLive flag: true when real synced rows exist, false -> labelled
 *     reference estimate (never faked as live)
 *
 * Auto-fresh: the route triggers a background price sync when data is stale
 * and caches its own response for 3 minutes.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { BASE_PRICES, istDate, modalPriceFor, pickMarkets, isStalePriceDate } from "@/lib/market-demo";
import { isPriceSyncStale, syncMarketPrices } from "@/lib/price-sync";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 3 * 60 * 1000;

const cache = new Map<string, { data: OverviewPayload; ts: number }>();

interface CropOverview {
  crop: string;
  modal: number;
  prevModal: number;
  delta: number;
  deltaPct: number;
  /** empty string when unknown - never a fabricated market name */
  bestMarket: string;
  bestDistrict: string;
  bestModal: number;
  markets: number;
  priceDate: string;
  isLive: boolean;
  /** live rows exist, but the newest observation is more than 3 days old */
  stale: boolean;
  source: string;
}

interface OverviewPayload {
  fetchedAt: string;
  liveCrops: number;
  crops: CropOverview[];
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

/** Reference (non-live) 2-point pseudo history so the board always shows all crops. */
function demoOverview(crop: string): { today: number; prev: number; date: string } {
  const markets = pickMarkets(null).slice(0, 8);
  const date = istDate(-1);
  const prevDate = istDate(-2);
  return {
    today: avg(markets.map((m) => modalPriceFor(date, crop, m.name))),
    prev: avg(markets.map((m) => modalPriceFor(prevDate, crop, m.name))),
    date,
  };
}

export async function GET() {
  const hit = cache.get("all");
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return NextResponse.json(hit.data);
  }

  // Keep prices fresh automatically - never blocks the read.
  try {
    if (await isPriceSyncStale()) void syncMarketPrices(false).catch(() => undefined);
  } catch {
    /* background sync is best-effort */
  }

  let crops: CropOverview[] = [];
  try {
    const stored = await db.priceRecord.findMany({ distinct: ["crop"], select: { crop: true } });
    const allCrops = Array.from(new Set([...Object.keys(BASE_PRICES), ...stored.map((s) => s.crop)])).sort();

    crops = await Promise.all(
      allCrops.map(async (crop) => {
        // enough rows to cover the two most recent dates for this crop
        const rows = await db.priceRecord.findMany({
          where: { crop },
          orderBy: [{ priceDate: "desc" }, { modal: "desc" }],
          take: 300,
          select: {
            market: true,
            district: true,
            modal: true,
            priceDate: true,
            source: true,
          },
        });

        if (rows.length === 0) {
          const d = demoOverview(crop);
          return {
            crop,
            modal: d.today,
            prevModal: d.prev,
            delta: d.today - d.prev,
            deltaPct: d.prev > 0 ? Math.round(((d.today - d.prev) / d.prev) * 1000) / 10 : 0,
            // reference estimate: no real best market is known, so none is claimed
            bestMarket: "",
            bestDistrict: "",
            bestModal: 0,
            markets: 0,
            priceDate: d.date,
            isLive: false,
            stale: false,
            source: "reference",
          } satisfies CropOverview;
        }

        const latestDate = rows[0].priceDate;
        const latestRows = rows.filter((r) => r.priceDate === latestDate);
        const dates = Array.from(new Set(rows.map((r) => r.priceDate))).sort();
        // only compare against a previous day within 7 days of the latest,
        // otherwise the % change is misleading (stale vs fresh sources mix)
        const prevCandidate = dates.length > 1 ? dates[dates.length - 2] : null;
        const prevDate =
          prevCandidate &&
          Date.parse(`${latestDate}T00:00:00Z`) - Date.parse(`${prevCandidate}T00:00:00Z`) <=
            7 * 86400000
            ? prevCandidate
            : null;
        const prevRows = prevDate ? rows.filter((r) => r.priceDate === prevDate) : [];

        const modal = avg(latestRows.map((r) => r.modal));
        const prevModal = prevRows.length > 0 ? avg(prevRows.map((r) => r.modal)) : modal;
        const best = [...latestRows].sort((a, b) => b.modal - a.modal)[0];
        const sources = new Set(latestRows.map((r) => r.source));

        return {
          crop,
          modal,
          prevModal,
          delta: modal - prevModal,
          deltaPct: prevModal > 0 ? Math.round(((modal - prevModal) / prevModal) * 1000) / 10 : 0,
          bestMarket: best?.market ?? "",
          bestDistrict: best?.district ?? "",
          bestModal: best?.modal ?? modal,
          markets: latestRows.length,
          priceDate: latestDate,
          isLive: true,
          stale: isStalePriceDate(latestDate),
          source: Array.from(sources)[0] ?? "AGMARKNET (data.gov.in)",
        } satisfies CropOverview;
      })
    );
  } catch (err) {
    console.error("GET /api/market/overview failed:", err);
    // hard fallback: all canonical crops as reference estimates
    crops = Object.keys(BASE_PRICES).sort().map((crop) => {
      const d = demoOverview(crop);
      return {
        crop,
        modal: d.today,
        prevModal: d.prev,
        delta: d.today - d.prev,
        deltaPct: d.prev > 0 ? Math.round(((d.today - d.prev) / d.prev) * 1000) / 10 : 0,
        bestMarket: "",
        bestDistrict: "",
        bestModal: 0,
        markets: 0,
        priceDate: d.date,
        isLive: false,
        stale: false,
        source: "reference",
      } satisfies CropOverview;
    });
  }

  const payload: OverviewPayload = {
    fetchedAt: new Date().toISOString(),
    liveCrops: crops.filter((c) => c.isLive).length,
    crops,
  };
  cache.set("all", { data: payload, ts: Date.now() });
  return NextResponse.json(payload);
}
