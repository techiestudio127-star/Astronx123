/**
 * POST/GET /api/market/sync
 *
 * Fetches the latest AGMARKNET mandi prices (Karnataka) from data.gov.in and
 * upserts them into the MarketPriceRecord table. Designed to be called once a
 * day by a scheduler (cron) so every new commodity/market/price appears in the
 * app automatically and history accumulates day by day.
 *
 * Requires DATA_GOV_API_KEY (free key from https://data.gov.in).
 * Response includes a count of stored rows and the latest arrival date.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fetchAgmarknetKarnataka } from "@/lib/agmarknet";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function runSync() {
  const apiKey = process.env.DATA_GOV_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        reason: "missing_key",
        message:
          "Set DATA_GOV_API_KEY (free key from https://data.gov.in) to enable live AGMARKNET sync.",
      },
      { status: 400 }
    );
  }

  let result;
  try {
    result = await fetchAgmarknetKarnataka(apiKey);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        reason: "upstream_unreachable",
        message: "data.gov.in could not be reached. Will retry on the next scheduled sync.",
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }

  const rows = result.rows;
  if (rows.length === 0) {
    return NextResponse.json({ ok: true, stored: 0, priceDate: null, message: "No records returned by AGMARKNET right now." });
  }

  // Upsert every row; duplicates (same commodity+market+date) are refreshed.
  let stored = 0;
  for (const r of rows) {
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
          fetchedAt: new Date(result.fetchedAt),
        },
        update: {
          minPrice: r.min,
          maxPrice: r.max,
          modalPrice: r.modal,
          district: r.district,
          fetchedAt: new Date(result.fetchedAt),
        },
      });
      stored += 1;
    } catch {
      /* skip individual bad rows */
    }
  }

  const latest = rows.map((r) => r.priceDate).sort().slice(-1)[0];
  return NextResponse.json({ ok: true, stored, priceDate: latest, fetchedAt: result.fetchedAt });
}

export async function POST() {
  return runSync();
}

export async function GET() {
  return runSync();
}
