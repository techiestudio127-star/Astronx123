import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr, cleanNum } from "@/lib/auth";

const farmInclude = {
  crops: { orderBy: { createdAt: "desc" as const } },
  expenses: { orderBy: { date: "desc" as const } },
  tasks: { orderBy: { createdAt: "desc" as const } },
  diseaseReports: { orderBy: { createdAt: "desc" as const } },
};

async function ownedFarm(farmerId: string, farmId: string) {
  return db.farm.findFirst({ where: { id: farmId, farmerId } });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "auth_required" }, { status: 401 });
    }
    const { id } = await params;
    const farm = await db.farm.findFirst({
      where: { id, farmerId: farmer.id },
      include: farmInclude,
    });
    if (!farm) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ farm });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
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
    const farm = await ownedFarm(farmer.id, id);
    if (!farm) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }

    const data: {
      name?: string;
      village?: string;
      district?: string;
      state?: string;
      landArea?: number;
      areaUnit?: string;
      soilType?: string | null;
      soilPh?: number | null;
      irrigation?: string | null;
      latitude?: number | null;
      longitude?: number | null;
    } = {};

    if ("name" in body) {
      const name = cleanStr(body.name, 80);
      if (!name) {
        return NextResponse.json({ error: "invalid_name" }, { status: 400 });
      }
      data.name = name;
    }

    if ("village" in body) {
      if (typeof body.village !== "string" && body.village !== null) {
        return NextResponse.json({ error: "invalid_village" }, { status: 400 });
      }
      data.village = body.village === null ? "" : cleanStr(body.village, 120);
    }

    if ("district" in body) {
      if (typeof body.district !== "string" && body.district !== null) {
        return NextResponse.json({ error: "invalid_district" }, { status: 400 });
      }
      data.district = body.district === null ? "" : cleanStr(body.district, 120);
    }

    if ("state" in body) {
      if (typeof body.state !== "string" && body.state !== null) {
        return NextResponse.json({ error: "invalid_state" }, { status: 400 });
      }
      data.state =
        body.state === null ? "" : cleanStr(body.state, 120) || "Karnataka";
    }

    if ("landArea" in body) {
      const n = cleanNum(body.landArea, 0.000001, 100000);
      if (n === null) {
        return NextResponse.json({ error: "invalid_land_area" }, { status: 400 });
      }
      data.landArea = n;
    }

    if ("areaUnit" in body) {
      if (body.areaUnit !== "acre" && body.areaUnit !== "hectare") {
        return NextResponse.json({ error: "invalid_area_unit" }, { status: 400 });
      }
      data.areaUnit = body.areaUnit;
    }

    if ("soilType" in body) {
      if (typeof body.soilType !== "string" && body.soilType !== null) {
        return NextResponse.json({ error: "invalid_soil_type" }, { status: 400 });
      }
      data.soilType =
        body.soilType === null ? null : cleanStr(body.soilType, 100) || null;
    }

    if ("irrigation" in body) {
      if (typeof body.irrigation !== "string" && body.irrigation !== null) {
        return NextResponse.json({ error: "invalid_irrigation" }, { status: 400 });
      }
      data.irrigation =
        body.irrigation === null ? null : cleanStr(body.irrigation, 100) || null;
    }

    if ("soilPh" in body) {
      if (body.soilPh === null) {
        data.soilPh = null;
      } else {
        const n = cleanNum(body.soilPh, 0, 14);
        if (n === null) {
          return NextResponse.json({ error: "invalid_soil_ph" }, { status: 400 });
        }
        data.soilPh = n;
      }
    }

    if ("latitude" in body) {
      if (body.latitude === null) {
        data.latitude = null;
      } else {
        const n = cleanNum(body.latitude, -90, 90);
        if (n === null) {
          return NextResponse.json({ error: "invalid_latitude" }, { status: 400 });
        }
        data.latitude = n;
      }
    }

    if ("longitude" in body) {
      if (body.longitude === null) {
        data.longitude = null;
      } else {
        const n = cleanNum(body.longitude, -180, 180);
        if (n === null) {
          return NextResponse.json({ error: "invalid_longitude" }, { status: 400 });
        }
        data.longitude = n;
      }
    }

    const updated = await db.farm.update({
      where: { id: farm.id },
      data,
      include: farmInclude,
    });
    return NextResponse.json({ farm: updated });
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
    const farm = await ownedFarm(farmer.id, id);
    if (!farm) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    await db.farm.delete({ where: { id: farm.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
