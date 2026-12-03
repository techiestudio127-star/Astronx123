import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { SESSION_COOKIE, sessionFrom, cookieOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const token = sessionFrom(req);
    if (token) {
      await db.farmer.updateMany({
        where: { sessionToken: token },
        data: { sessionToken: null },
      });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
