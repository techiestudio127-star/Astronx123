import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  SESSION_COOKIE,
  hashPin,
  verifyPin,
  isLegacyPinHash,
  loginLockRemainingSec,
  recordFailedLogin,
  clearLoginAttempts,
  newSessionToken,
  cookieOptions,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }

    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const pin = typeof body.pin === "string" ? body.pin.trim() : "";
    if (!phone || !pin) {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }

    // Brute-force protection: lock the phone after repeated failures.
    const lockSec = loginLockRemainingSec(phone);
    if (lockSec > 0) {
      return NextResponse.json(
        { error: "too_many_attempts", retryAfterSec: lockSec },
        { status: 429 }
      );
    }

    const farmer = await db.farmer.findUnique({ where: { phone } });
    if (!farmer || !verifyPin(pin, farmer.pinHash)) {
      recordFailedLogin(phone);
      return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
    }

    clearLoginAttempts(phone);

    // Transparent security upgrade for pre-hardening (unsalted sha256) accounts.
    if (isLegacyPinHash(farmer.pinHash)) {
      try {
        await db.farmer.update({
          where: { id: farmer.id },
          data: { pinHash: hashPin(pin) },
        });
      } catch {
        // upgrade is best-effort; login proceeds with the legacy hash
      }
    }

    const token = newSessionToken();
    await db.farmer.update({
      where: { id: farmer.id },
      data: { sessionToken: token },
    });

    const res = NextResponse.json({
      farmer: { id: farmer.id, name: farmer.name, phone: farmer.phone, language: farmer.language },
    });
    res.cookies.set(SESSION_COOKIE, token, cookieOptions());
    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
