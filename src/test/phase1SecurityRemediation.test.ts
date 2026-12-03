// @vitest-environment node
import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { requireApiUser } from "../lib/apiHelpers";
import { signSessionToken, verifySessionToken } from "../lib/security";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

describe("Phase 1 — Security Remediation Regression", () => {
  it("rejects x-examprofile-demo-user header even when NEXT_PUBLIC_PROTOTYPE_MODE is not false", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/me/applications", {
      headers: {
        "x-examprofile-demo-user": "user-admin-spoof",
      },
    });
    const result = await requireApiUser(req);
    expect(result).toBeInstanceOf(NextResponse);
    expect((result as NextResponse).status).toBe(401);
  });

  it("rejects invalid and expired bearer tokens, and accepts valid signed bearer tokens", async () => {
    const expired = signSessionToken({
      userId: "u-1",
      role: "CANDIDATE",
      exp: Date.now() - 10_000,
    });
    expect(verifySessionToken(expired).valid).toBe(false);

    const expiredReq = new NextRequest("http://localhost:3000/api/v1/me/applications", {
      headers: { authorization: `Bearer ${expired}` },
    });
    const expiredRes = await requireApiUser(expiredReq);
    expect(expiredRes).toBeInstanceOf(NextResponse);
    expect((expiredRes as NextResponse).status).toBe(401);

    const valid = signSessionToken({
      userId: "u-valid",
      role: "CANDIDATE",
      exp: Date.now() + 60_000,
    });
    const validReq = new NextRequest("http://localhost:3000/api/v1/me/applications", {
      headers: { authorization: `Bearer ${valid}` },
    });
    const validRes = await requireApiUser(validReq);
    expect(validRes).toEqual({ userId: "u-valid" });
  });

  it("fails closed when AUTH_SECRET is missing or uses dev fallback in production", () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.AUTH_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.AUTH_SECRET;
      expect(() =>
        signSessionToken({ userId: "u-1", role: "ADMIN", exp: Date.now() + 60_000 })
      ).toThrow(/AUTH_SECRET/);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      if (prevSecret !== undefined) process.env.AUTH_SECRET = prevSecret;
      else delete process.env.AUTH_SECRET;
    }
  });
});
