import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr, cleanNum } from "@/lib/auth";

const SEVERITIES = ["low", "medium", "high"];
const MAX_IMAGE_CHARS = 300000;
const MAX_RECOMMENDATION_CHARS = 10000;

export async function GET(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ error: "auth_required" }, { status: 401 });
    }
    const reports = await db.diseaseReport.findMany({
      where: { farm: { farmerId: farmer.id } },
      include: { farm: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ reports });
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

    let farmId: string | null = null;
    const rawFarmId = typeof body.farmId === "string" ? body.farmId : "";
    if (rawFarmId) {
      const farm = await db.farm.findFirst({
        where: { id: rawFarmId, farmerId: farmer.id },
      });
      if (!farm) {
        return NextResponse.json({ error: "not_found" }, { status: 404 });
      }
      farmId = farm.id;
    }

    const cropName = cleanStr(body.cropName, 80);
    if (!cropName) {
      return NextResponse.json({ error: "invalid_crop_name" }, { status: 400 });
    }

    let imageData: string | null = null;
    if (body.imageData !== undefined && body.imageData !== null) {
      if (typeof body.imageData !== "string" || body.imageData.length > MAX_IMAGE_CHARS) {
        return NextResponse.json({ error: "invalid_image_data" }, { status: 400 });
      }
      imageData = body.imageData;
    }

    const diagnosis = cleanStr(body.diagnosis, 200);
    if (!diagnosis) {
      return NextResponse.json({ error: "invalid_diagnosis" }, { status: 400 });
    }

    let confidence: number | null = null;
    if (body.confidence !== undefined && body.confidence !== null) {
      const n = cleanNum(body.confidence, 0, 1);
      if (n === null) {
        return NextResponse.json({ error: "invalid_confidence" }, { status: 400 });
      }
      confidence = n;
    }

    const severity =
      typeof body.severity === "string" && SEVERITIES.includes(body.severity)
        ? body.severity
        : null;

    let recommendations: string | null = null;
    if (body.recommendations !== undefined && body.recommendations !== null) {
      if (typeof body.recommendations !== "string") {
        return NextResponse.json({ error: "invalid_recommendations" }, { status: 400 });
      }
      recommendations = body.recommendations.slice(0, MAX_RECOMMENDATION_CHARS) || null;
    }

    const report = await db.diseaseReport.create({
      data: {
        farmId,
        cropName,
        imageData,
        diagnosis,
        confidence,
        severity,
        recommendations,
      },
    });
    return NextResponse.json({ report });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
