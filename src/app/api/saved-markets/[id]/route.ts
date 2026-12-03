import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const farmer = await currentFarmer(req);
    if (!farmer) return NextResponse.json({ error: "auth_required" }, { status: 401 });
    const market = await db.savedMarket.findFirst({
      where: { id, farmerId: farmer.id },
    });
    if (!market) return NextResponse.json({ error: "not_found" }, { status: 404 });
    await db.savedMarket.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("saved-markets DELETE error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
