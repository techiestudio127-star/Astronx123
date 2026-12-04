/**
 * POST /api/market/sync  -> force a live AGMARKNET price sync right now.
 * GET  /api/market/sync  -> status of the last sync.
 *
 * POST requires a logged-in farmer (it triggers web searches + LLM calls).
 */
import { NextRequest, NextResponse } from "next/server";
import { getLastPriceSync, syncMarketPrices } from "@/lib/price-sync";
import { currentFarmer } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    const summary = await syncMarketPrices(true);
    return NextResponse.json({ ok: summary.status !== "failed", summary });
  } catch (err) {
    console.error("POST /api/market/sync failed:", err);
    return NextResponse.json({ ok: false, error: "sync_failed" }, { status: 500 });
  }
}

export async function GET() {
  const st = await getLastPriceSync();
  return NextResponse.json({
    lastSyncAt: st?.lastSyncAt?.toISOString() ?? null,
    lastStatus: st?.lastStatus ?? "never",
    lastResult: st?.lastResult ?? "",
    stale: st ? Date.now() - st.lastSyncAt.getTime() > 60 * 60 * 1000 : true,
  });
}
