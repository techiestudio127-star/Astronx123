import { createHash, randomBytes } from "crypto";
import { db } from "@/lib/db";
import { NextRequest } from "next/server";

export const SESSION_COOKIE = "km_session";

export function hashPin(pin: string): string {
  return createHash("sha256").update(`krishimitra::${pin}`).digest("hex");
}

export function newSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function sessionFrom(req: NextRequest): string | null {
  return req.cookies.get(SESSION_COOKIE)?.value ?? null;
}

/** Returns the authenticated Farmer or null. */
export async function currentFarmer(req: NextRequest) {
  const token = sessionFrom(req);
  if (!token) return null;
  try {
    const farmer = await db.farmer.findUnique({
      where: { sessionToken: token },
      select: { id: true, name: true, phone: true, language: true, createdAt: true },
    });
    return farmer;
  } catch {
    return null;
  }
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  };
}

/** Basic input validation helpers */
export function cleanStr(v: unknown, maxLen = 200): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, maxLen);
}

export function cleanNum(v: unknown, min?: number, max?: number): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  if (Number.isNaN(n)) return null;
  if (min != null && n < min) return null;
  if (max != null && n > max) return null;
  return n;
}
