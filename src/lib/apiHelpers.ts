import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth/session";
import { checkRateLimit, verifySessionToken } from "@/lib/security";

export function withRateLimit(req: NextRequest, limit = 120) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`api-v1:${ip}:${req.nextUrl.pathname}`, limit, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again shortly.", apiVersion: "v1" },
      { status: 429 }
    );
  }
  return null;
}

/**
 * Validates user identity strictly from a signed Bearer token or server-side HTTP-only session cookie.
 * Never trusts client-controlled identity headers.
 */
export async function requireApiUser(
  req: NextRequest
): Promise<{ userId: string } | NextResponse> {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const token = auth.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified.valid && verified.payload) {
      return { userId: verified.payload.userId };
    }
    return NextResponse.json({ error: "Invalid or expired bearer token" }, { status: 401 });
  }

  const sessionUser = await getSessionFromCookies().catch(() => null);
  if (sessionUser) {
    return { userId: sessionUser.id };
  }

  return NextResponse.json(
    { error: "Authentication required" },
    { status: 401 }
  );
}
