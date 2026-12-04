import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentFarmer, cleanStr } from "@/lib/auth";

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
    const task = await db.farmTask.findFirst({
      where: { id, farm: { farmerId: farmer.id } },
    });
    if (!task) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }

    const data: {
      done?: boolean;
      title?: string;
      dueDate?: Date | null;
    } = {};

    if ("done" in body) {
      if (typeof body.done !== "boolean") {
        return NextResponse.json({ error: "invalid_done" }, { status: 400 });
      }
      data.done = body.done;
    }

    if ("title" in body) {
      const title = cleanStr(body.title, 120);
      if (!title) {
        return NextResponse.json({ error: "invalid_title" }, { status: 400 });
      }
      data.title = title;
    }

    if ("dueDate" in body) {
      const d = toDateTime(body.dueDate);
      if (!d.ok) {
        return NextResponse.json({ error: "invalid_due_date" }, { status: 400 });
      }
      data.dueDate = d.value;
    }

    const updated = await db.farmTask.update({ where: { id: task.id }, data });
    return NextResponse.json({ task: updated });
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
    const task = await db.farmTask.findFirst({
      where: { id, farm: { farmerId: farmer.id } },
    });
    if (!task) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    await db.farmTask.delete({ where: { id: task.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
