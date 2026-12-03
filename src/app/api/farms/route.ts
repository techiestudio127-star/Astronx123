import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr, cleanNum } from "@/lib/auth";

const farmInclude = {
  crops: { orderBy: { createdAt: "desc" as const } },
  expenses: { orderBy: { date: "desc" as const } },
  tasks: { orderBy: { createdAt: "desc" as const } },
  diseaseReports: { orderBy: { createdAt: "desc" as const } },
};

export async function GET(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "auth_required" }, { status: 401 });
    }
    const farms = await db.farm.findMany({
      where: { farmerId: farmer.id },
      orderBy: { updatedAt: "desc" },
      include: farmInclude,
    });
    return NextResponse.json({ farms });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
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

    const name = cleanStr(body.name, 80);
    if (!name) {
      return NextResponse.json({ error: "invalid_name" }, { status: 400 });
    }

    let landArea = 1;
    if (body.landArea !== undefined && body.landArea !== null) {
      const n = cleanNum(body.landArea, 0.000001, 100000);
      if (n === null) {
        return NextResponse.json({ error: "invalid_land_area" }, { status: 400 });
      }
      landArea = n;
    }

    const areaUnit =
      body.areaUnit === "acre" || body.areaUnit === "hectare" ? body.areaUnit : "acre";

    const village = cleanStr(body.village, 120);
    const district = cleanStr(body.district, 120);
    const state = cleanStr(body.state, 120) || "Karnataka";
    const soilType = cleanStr(body.soilType, 100) || null;
    const irrigation = cleanStr(body.irrigation, 100) || null;

    let soilPh: number | null = null;
    if (body.soilPh !== undefined && body.soilPh !== null) {
      const n = cleanNum(body.soilPh, 0, 14);
      if (n === null) {
        return NextResponse.json({ error: "invalid_soil_ph" }, { status: 400 });
      }
      soilPh = n;
    }

    let latitude: number | null = null;
    if (body.latitude !== undefined && body.latitude !== null) {
      const n = cleanNum(body.latitude, -90, 90);
      if (n === null) {
        return NextResponse.json({ error: "invalid_latitude" }, { status: 400 });
      }
      latitude = n;
    }

    let longitude: number | null = null;
    if (body.longitude !== undefined && body.longitude !== null) {
      const n = cleanNum(body.longitude, -180, 180);
      if (n === null) {
        return NextResponse.json({ error: "invalid_longitude" }, { status: 400 });
      }
      longitude = n;
    }

    const farm = await db.farm.create({
      data: {
        farmerId: farmer.id,
        name,
        village,
        district,
        state,
        landArea,
        areaUnit,
        soilType,
        soilPh,
        irrigation,
        latitude,
        longitude,
      },
    });
    return NextResponse.json({ farm });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
