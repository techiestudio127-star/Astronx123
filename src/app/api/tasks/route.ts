import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr } from "@/lib/auth";

const CATEGORIES = ["sowing", "irrigation", "fertilizer", "pest", "harvest", "general"];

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

    const title = cleanStr(body.title, 120);
    if (!title) {
      return NextResponse.json({ error: "invalid_title" }, { status: 400 });
    }

    const category =
      typeof body.category === "string" && CATEGORIES.includes(body.category)
        ? body.category
        : "general";

    const parsed = toDateTime(body.dueDate);
    if (!parsed.ok) {
      return NextResponse.json({ error: "invalid_due_date" }, { status: 400 });
    }

    const task = await db.farmTask.create({
      data: {
        farmId: farm.id,
        title,
        category,
        dueDate: parsed.value,
      },
    });
    return NextResponse.json({ task });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
