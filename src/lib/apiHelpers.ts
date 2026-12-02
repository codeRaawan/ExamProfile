import { NextRequest, NextResponse } from "next/server";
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

export function requireApiUser(req: NextRequest): { userId: string } | NextResponse {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const token = auth.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified.valid && verified.payload) {
      return { userId: verified.payload.userId };
    }
    return NextResponse.json({ error: "Invalid or expired bearer token" }, { status: 401 });
  }
  // Prototype demo user header fallback when running local demo
  const demoUser = req.headers.get("x-examprofile-demo-user");
  if (demoUser && process.env.NEXT_PUBLIC_PROTOTYPE_MODE !== "false") {
    return { userId: demoUser };
  }
  return NextResponse.json(
    { error: "Authentication required (Bearer token missing)" },
    { status: 401 }
  );
}
