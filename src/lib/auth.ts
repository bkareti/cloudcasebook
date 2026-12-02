import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Single-admin authentication (decision D5): a password from ADMIN_PASSWORD and an
 * HttpOnly cookie signed with ADMIN_SESSION_SECRET. No user table, no provider.
 * Shared by proxy.ts (route gate) and every server action or route handler (re-check).
 */

export const ADMIN_COOKIE = "ac_admin";
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be set to at least 32 characters.");
  }
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Constant-time password check. Returns false when ADMIN_PASSWORD is unset. */
export function checkPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // Compare HMACs so differing lengths don't leak through timing.
  return safeEqual(sign(`pw:${candidate}`), sign(`pw:${expected}`));
}

/** Token format: "<expiryEpochSeconds>.<hmac>". */
export function createSessionToken(now = Date.now()): string {
  const exp = Math.floor(now / 1000) + SESSION_TTL_SECONDS;
  return `${exp}.${sign(`session:${exp}`)}`;
}

export function verifySessionToken(token: string | undefined | null, now = Date.now()): boolean {
  if (!token) return false;
  const [expRaw, mac] = token.split(".");
  const exp = Number(expRaw);
  if (!expRaw || !mac || !Number.isFinite(exp) || exp * 1000 < now) return false;
  try {
    return safeEqual(mac, sign(`session:${exp}`));
  } catch {
    return false;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};
