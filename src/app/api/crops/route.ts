import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr, cleanNum } from "@/lib/auth";

const CROP_STATUSES = ["planned", "active", "harvested"];

function toDateTime(v: unknown): { ok: true; value: Date | null } | { ok: false } {
  if (v === undefined || v === null || v === "") return { ok: true, value: null };
  if (typeof v !== "string") return { ok: false };
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return { ok: false };
  return { ok: true, value: d };
}

export async function POST(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "auth_required" }, { status: 401 });
    }
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }

    const farmId = typeof body.farmId === "string" ? body.farmId : "";
    if (!farmId) {
      return NextResponse.json({ error: "invalid_farm_id" }, { status: 400 });
    }
    const farm = await db.farm.findFirst({ where: { id: farmId, farmerId: farmer.id } });
    if (!farm) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const cropName = cleanStr(body.cropName, 80);
    if (!cropName) {
      return NextResponse.json({ error: "invalid_crop_name" }, { status: 400 });
    }

    const variety = cleanStr(body.variety, 120) || null;

    const sowing = toDateTime(body.sowingDate);
    if (!sowing.ok) {
      return NextResponse.json({ error: "invalid_sowing_date" }, { status: 400 });
    }
    const harvest = toDateTime(body.harvestDate);
    if (!harvest.ok) {
      return NextResponse.json({ error: "invalid_harvest_date" }, { status: 400 });
    }

    const status =
      typeof body.status === "string" && CROP_STATUSES.includes(body.status)
        ? body.status
        : "active";

    let expectedYield: number | null = null;
    if (body.expectedYield !== undefined && body.expectedYield !== null) {
      const n = cleanNum(body.expectedYield, 0, 1e7);
      if (n === null) {
        return NextResponse.json({ error: "invalid_expected_yield" }, { status: 400 });
      }
      expectedYield = n;
    }

    let expectedPrice: number | null = null;
    if (body.expectedPrice !== undefined && body.expectedPrice !== null) {
      const n = cleanNum(body.expectedPrice, 0, 1e7);
      if (n === null) {
        return NextResponse.json({ error: "invalid_expected_price" }, { status: 400 });
      }
      expectedPrice = n;
    }

    const notes = cleanStr(body.notes, 500) || null;

    const crop = await db.cropRecord.create({
      data: {
        farmId: farm.id,
        cropName,
        variety,
        sowingDate: sowing.value,
        harvestDate: harvest.value,
        status,
        expectedYield,
        expectedPrice,
        notes,
      },
    });
    return NextResponse.json({ crop });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
