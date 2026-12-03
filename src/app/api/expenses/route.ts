import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr, cleanNum } from "@/lib/auth";

const CATEGORIES = [
  "seed",
  "fertilizer",
  "pesticide",
  "labour",
  "irrigation",
  "transport",
  "equipment",
  "other",
];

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

    if (typeof body.category !== "string" || !CATEGORIES.includes(body.category)) {
      return NextResponse.json({ error: "invalid_category" }, { status: 400 });
    }
    const category = body.category;

    const amount = cleanNum(body.amount, 0.01, 1e9);
    if (amount === null) {
      return NextResponse.json({ error: "invalid_amount" }, { status: 400 });
    }

    const note = cleanStr(body.note, 500) || null;

    const parsed = toDateTime(body.date);
    if (!parsed.ok) {
      return NextResponse.json({ error: "invalid_date" }, { status: 400 });
    }

    const expense = await db.expense.create({
      data: {
        farmId: farm.id,
        category,
        amount,
        note,
        ...(parsed.value ? { date: parsed.value } : {}),
      },
    });
    return NextResponse.json({ expense });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
