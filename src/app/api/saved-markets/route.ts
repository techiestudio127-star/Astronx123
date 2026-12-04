import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) return NextResponse.json({ error: "auth_required" }, { status: 401 });
    const markets = await db.savedMarket.findMany({
      where: { farmerId: farmer.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ markets });
  } catch (err) {
    console.error("saved-markets GET error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) return NextResponse.json({ error: "auth_required" }, { status: 401 });
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
    const name = cleanStr(body.name, 120);
    const district = cleanStr(body.district, 80);
    const address = cleanStr(body.address, 300);
    if (!name) return NextResponse.json({ error: "invalid_name" }, { status: 400 });
    const market = await db.savedMarket.create({
      data: { farmerId: farmer.id, name, district, address: address || null },
    });
    return NextResponse.json({ market }, { status: 201 });
  } catch (err) {
    console.error("saved-markets POST error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
