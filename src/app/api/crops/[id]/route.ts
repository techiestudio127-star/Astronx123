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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "auth_required" }, { status: 401 });
    }
    const { id } = await params;
    const crop = await db.cropRecord.findFirst({
      where: { id, farm: { farmerId: farmer.id } },
    });
    if (!crop) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }

    const data: {
      cropName?: string;
      variety?: string | null;
      sowingDate?: Date | null;
      harvestDate?: Date | null;
      status?: string;
      expectedYield?: number | null;
      expectedPrice?: number | null;
      notes?: string | null;
    } = {};

    if ("cropName" in body) {
      const cropName = cleanStr(body.cropName, 80);
      if (!cropName) {
        return NextResponse.json({ error: "invalid_crop_name" }, { status: 400 });
      }
      data.cropName = cropName;
    }

    if ("variety" in body) {
      if (typeof body.variety !== "string" && body.variety !== null) {
        return NextResponse.json({ error: "invalid_variety" }, { status: 400 });
      }
      data.variety = body.variety === null ? null : cleanStr(body.variety, 120) || null;
    }

    if ("sowingDate" in body) {
      const d = toDateTime(body.sowingDate);
      if (!d.ok) {
        return NextResponse.json({ error: "invalid_sowing_date" }, { status: 400 });
      }
      data.sowingDate = d.value;
    }

    if ("harvestDate" in body) {
      const d = toDateTime(body.harvestDate);
      if (!d.ok) {
        return NextResponse.json({ error: "invalid_harvest_date" }, { status: 400 });
      }
      data.harvestDate = d.value;
    }

    if ("status" in body) {
      if (typeof body.status !== "string" || !CROP_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "invalid_status" }, { status: 400 });
      }
      data.status = body.status;
    }

    if ("expectedYield" in body) {
      if (body.expectedYield === null) {
        data.expectedYield = null;
      } else {
        const n = cleanNum(body.expectedYield, 0, 1e7);
        if (n === null) {
          return NextResponse.json({ error: "invalid_expected_yield" }, { status: 400 });
        }
        data.expectedYield = n;
      }
    }

    if ("expectedPrice" in body) {
      if (body.expectedPrice === null) {
        data.expectedPrice = null;
      } else {
        const n = cleanNum(body.expectedPrice, 0, 1e7);
        if (n === null) {
          return NextResponse.json({ error: "invalid_expected_price" }, { status: 400 });
        }
        data.expectedPrice = n;
      }
    }

    if ("notes" in body) {
      if (typeof body.notes !== "string" && body.notes !== null) {
        return NextResponse.json({ error: "invalid_notes" }, { status: 400 });
      }
      data.notes = body.notes === null ? null : cleanStr(body.notes, 500) || null;
    }

    const updated = await db.cropRecord.update({ where: { id: crop.id }, data });
    return NextResponse.json({ crop: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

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
    const crop = await db.cropRecord.findFirst({
      where: { id, farm: { farmerId: farmer.id } },
    });
    if (!crop) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    await db.cropRecord.delete({ where: { id: crop.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
