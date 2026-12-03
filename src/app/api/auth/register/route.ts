import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  SESSION_COOKIE,
  hashPin,
  newSessionToken,
  cookieOptions,
  cleanStr,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }

    const name = cleanStr(body.name, 80);
    if (!name) {
      return NextResponse.json({ error: "invalid_name" }, { status: 400 });
    }

    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    if (!/^[0-9]{10,13}$/.test(phone)) {
      return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
    }

    const pin = typeof body.pin === "string" ? body.pin.trim() : "";
    if (!/^[0-9]{4,6}$/.test(pin)) {
      return NextResponse.json({ error: "invalid_pin" }, { status: 400 });
    }

    const language =
      typeof body.language === "string" && ["kn", "hi", "en"].includes(body.language)
        ? body.language
        : "kn";

    const existing = await db.farmer.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json({ error: "phone_exists" }, { status: 409 });
    }

    const token = newSessionToken();
    let farmer: { id: string; name: string; phone: string; language: string };
    try {
      farmer = await db.farmer.create({
        data: {
          name,
          phone,
          pinHash: hashPin(pin),
          language,
          sessionToken: token,
        },
        select: { id: true, name: true, phone: true, language: true },
      });
    } catch (e) {
      // Unique constraint race on phone
      if ((e as { code?: string })?.code === "P2002") {
        return NextResponse.json({ error: "phone_exists" }, { status: 409 });
      }
      throw e;
    }

    const res = NextResponse.json({ farmer });
    res.cookies.set(SESSION_COOKIE, token, cookieOptions());
    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
