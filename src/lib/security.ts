import crypto from "crypto";
import { DEV_FALLBACK_AUTH_SECRET } from "./env";
import { getRateLimitProvider, type RateLimitResult } from "./rateLimit";

/**
 * Provider-neutral rate limiter (defaults to in-memory single-instance store).
 */
export function checkRateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000
): RateLimitResult {
  return getRateLimitProvider().consume(key, limit, windowMs);
}

/**
 * PBKDF2 password hashing with random salt (for future PostgreSQL User auth).
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
  return crypto.timingSafeEqual(Buffer.from(derived, "hex"), Buffer.from(expectedHex, "hex"));
}

function getSigningSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret === DEV_FALLBACK_AUTH_SECRET || secret.length < 32) {
      throw new Error("AUTH_SECRET must be configured with a strong secret in production.");
    }
    return secret;
  }
  return secret || DEV_FALLBACK_AUTH_SECRET;
}

/**
 * Signs a stateless HMAC-SHA256 session token.
 */
export function signSessionToken(payload: { userId: string; role: string; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string
): { valid: boolean; payload?: { userId: string; role: string; exp: number } } {
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return { valid: false };
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  if (sig.length !== expectedSig.length) return { valid: false };
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return { valid: false };
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      userId: string;
      role: string;
      exp: number;
    };
    if (Date.now() > payload.exp) return { valid: false };
    return { valid: true, payload };
  } catch {
    return { valid: false };
  }
}

/**
 * Strips HTML tags and control characters from untrusted text input.
 */
export function sanitizeTextInput(input: string): string {
  return input
    .replace(/<[^>]*>?/gm, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
}
