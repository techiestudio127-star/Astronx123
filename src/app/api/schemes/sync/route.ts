/**
 * POST /api/schemes/sync -> force a scheme discovery + seed sync right now.
 * GET  /api/schemes/sync -> status of the last scheme sync.
 *
 * POST requires a logged-in farmer (it triggers web searches + LLM calls).
 * The schemes response cache is cleared so the next read reflects new rows.
 */
import { NextRequest, NextResponse } from "next/server";
import { getLastSchemeSync, syncSchemes } from "@/lib/scheme-sync";
import { currentFarmer } from "@/lib/auth";
import { clearSchemesCache } from "../route";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    const result = await syncSchemes(true);
    clearSchemesCache();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("POST /api/schemes/sync failed:", err);
    return NextResponse.json({ ok: false, error: "sync_failed" }, { status: 500 });
  }
}

export async function GET() {
  const st = await getLastSchemeSync();
  return NextResponse.json({
    lastSyncAt: st?.lastSyncAt?.toISOString() ?? null,
    lastStatus: st?.lastStatus ?? "never",
    lastResult: st?.lastResult ?? "",
  });
}
