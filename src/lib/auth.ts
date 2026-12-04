import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { db } from "@/lib/db";
import { NextRequest } from "next/server";

export const SESSION_COOKIE = "km_session";

/** Prefix identifying the hardened per-user-salt scrypt PIN hash format. */
const SCRYPT_PREFIX = "scrypt$";
const SCRYPT_KEYLEN = 64;

/**
 * Hash a PIN with scrypt and a per-user random salt.
 * Format: scrypt$<saltHex>$<hashHex>  (never store the PIN in clear form).
 */
export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(pin, salt, SCRYPT_KEYLEN, { N: 16384, r: 8, p: 1 });
  return `${SCRYPT_PREFIX}${salt.toString("hex")}$${hash.toString("hex")}`;
}

/**
 * Constant-time PIN verification. Supports BOTH hash formats:
 *  - hardened scrypt (scrypt$<salt>$<hash>)
 *  - legacy unsalted sha256 (pre-hardening accounts, migrated on next login)
 */
export function verifyPin(pin: string, stored: string): boolean {
  try {
    if (stored.startsWith(SCRYPT_PREFIX)) {
      const [, saltHex, hashHex] = stored.split("$");
      if (!saltHex || !hashHex) return false;
      const hash = scryptSync(pin, Buffer.from(saltHex, "hex"), SCRYPT_KEYLEN, {
        N: 16384,
        r: 8,
        p: 1,
      });
      const expected = Buffer.from(hashHex, "hex");
      if (expected.length !== hash.length) return false;
      return timingSafeEqual(hash, expected);
    }
    // legacy format - keep existing farmers able to log in
    const legacy = createHash("sha256").update(`krishimitra::${pin}`).digest("hex");
    return legacy === stored;
  } catch {
    return false;
  }
}

/** True when the stored hash is the old weak format and should be upgraded. */
export function isLegacyPinHash(stored: string): boolean {
  return typeof stored === "string" && !stored.startsWith(SCRYPT_PREFIX);
}

/* ------------------------- login rate limiting ------------------------- */

interface AttemptRecord {
  fails: number;
  lockedUntil: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const attempts = new Map<string, AttemptRecord>();

/** Remaining lockout seconds for a phone (0 = not locked). */
export function loginLockRemainingSec(phone: string): number {
  const rec = attempts.get(phone);
  if (!rec) return 0;
  const remain = rec.lockedUntil - Date.now();
  if (remain <= 0) {
    attempts.delete(phone);
    return 0;
  }
  return Math.ceil(remain / 1000);
}

export function recordFailedLogin(phone: string): void {
  const rec = attempts.get(phone) ?? { fails: 0, lockedUntil: 0 };
  rec.fails += 1;
  if (rec.fails >= MAX_FAILED_ATTEMPTS) {
    rec.lockedUntil = Date.now() + LOCKOUT_MS;
    rec.fails = 0; // restart counting after the lockout expires
  }
  attempts.set(phone, rec);
}

export function clearLoginAttempts(phone: string): void {
  attempts.delete(phone);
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
