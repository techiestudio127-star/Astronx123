import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "auth_required" }, { status: 401 });
    }
    const { id } = await params;
    const report = await db.diseaseReport.findFirst({
      where: { id, farm: { farmerId: farmer.id } },
    });
    if (!report) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    await db.diseaseReport.delete({ where: { id: report.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
