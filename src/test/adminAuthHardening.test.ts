// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

const mockCookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      mockCookieJar.has(name) ? { name, value: mockCookieJar.get(name)! } : undefined,
    set: (name: string, value: string, opts?: { expires?: Date }) => {
      if (!value || (opts?.expires && opts.expires.getTime() <= Date.now())) {
        mockCookieJar.delete(name);
      } else {
        mockCookieJar.set(name, value);
      }
    },
  }),
}));
import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as adminUsersGet } from "@/app/api/admin/users/route";
import {
  computeProgressiveDelayMs,
  createUserSession,
  hashPassword,
  isAccountLocked,
  recordFailedLoginAttempt,
  resolveSessionToken,
  revokeSessionById,
} from "@/lib/auth";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  InMemoryRateLimitProvider,
  UpstashRedisRestRateLimitProvider,
  consumeRateLimitAsync,
  getRateLimitProvider,
} from "@/lib/rateLimit";

function makeLoginReq(body: Record<string, unknown>, ip: string) {
  return new NextRequest("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("Admin Authentication Hardening & Brute-Force Protection", () => {
  it("computes bounded progressive delays for repeated failures", () => {
    expect(computeProgressiveDelayMs(0)).toBe(0);
    expect(computeProgressiveDelayMs(1)).toBe(0);
    expect(computeProgressiveDelayMs(2)).toBe(350);
    expect(computeProgressiveDelayMs(3)).toBe(700);
    expect(computeProgressiveDelayMs(10)).toBe(2000);
  });

  it("enforces atomic account lockout under concurrent failed login attempts and recovers on expiry", async () => {
    const prisma = getPrismaClient();
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const adminEmail = `sec_admin_${suffix}@example.com`;
    const password = "StrongAdmin#Password9";

    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        name: "Security Test Admin",
        passwordHash: hashPassword(password),
        role: "ADMIN",
        accountStatus: "ACTIVE",
      },
    });

    try {
      // 6 concurrent failed attempts on the same user
      const results = await Promise.all(
        Array.from({ length: 6 }, () => recordFailedLoginAttempt(admin.id))
      );
      const maxCount = Math.max(...results.map((r) => r.failedLoginCount));
      expect(maxCount).toBe(6);

      const lockedRow = await prisma.user.findUnique({ where: { id: admin.id } });
      expect(isAccountLocked(lockedRow?.lockedUntil)).toBe(true);

      // Login attempt while locked must return 429 even from a fresh IP
      const lockedRes = await loginPost(
        makeLoginReq({ email: adminEmail, password, portal: "admin" }, `10.10.1.${Math.floor(Math.random() * 200)}`)
      );
      expect(lockedRes.status).toBe(429);

      // Simulate lockout expiry
      await prisma.user.update({
        where: { id: admin.id },
        data: { lockedUntil: new Date(Date.now() - 1000) },
      });

      const recoveredRes = await loginPost(
        makeLoginReq({ email: adminEmail, password, portal: "admin" }, `10.10.2.${Math.floor(Math.random() * 200)}`)
      );
      expect(recoveredRes.status).toBe(200);
      const body = await recoveredRes.json();
      expect(body.user.email).toBe(adminEmail);
      expect(body.user.passwordHash).toBeUndefined();

      const afterSuccess = await prisma.user.findUnique({ where: { id: admin.id } });
      expect(afterSuccess?.failedLoginCount).toBe(0);
      expect(afterSuccess?.lockedUntil).toBeNull();

      // Verify audit logs recorded lockout + success without leaking password
      const logs = await prisma.auditLog.findMany({
        where: { entityId: admin.id },
        orderBy: { createdAt: "desc" },
      });
      expect(logs.some((l) => l.action === "LOGIN_BLOCKED_LOCKOUT")).toBe(true);
      expect(logs.some((l) => l.action === "ADMIN_LOGIN_SUCCESS")).toBe(true);
      expect(logs.every((l) => !l.detail.includes(password))).toBe(true);
    } finally {
      await prisma.auditLog.deleteMany({ where: { entityId: admin.id } });
      await prisma.userSession.deleteMany({ where: { userId: admin.id } });
      await prisma.user.delete({ where: { id: admin.id } });
    }
  });

  it("returns generic 401 errors, rejects candidates on admin portal, and enforces account/IP throttling", async () => {
    const prisma = getPrismaClient();
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const candEmail = `sec_cand_${suffix}@example.com`;
    const candPass = "CandStrong#Pass1";

    const cand = await prisma.user.create({
      data: {
        email: candEmail,
        name: "Candidate User",
        passwordHash: hashPassword(candPass),
        role: "CANDIDATE",
        accountStatus: "ACTIVE",
      },
    });

    try {
      // Generic error for unknown email vs wrong password
      const unknownRes = await loginPost(
        makeLoginReq({ email: `missing_${suffix}@example.com`, password: "WrongPassword1" }, "10.20.0.1")
      );
      const wrongRes = await loginPost(
        makeLoginReq({ email: candEmail, password: "WrongPassword1" }, "10.20.0.2")
      );
      expect(unknownRes.status).toBe(401);
      expect(wrongRes.status).toBe(401);
      expect((await unknownRes.json()).error).toBe("Invalid email or password.");
      expect((await wrongRes.json()).error).toBe("Invalid email or password.");

      // Candidate rejected on admin portal with 403 and no session cookie
      const portalRes = await loginPost(
        makeLoginReq({ email: candEmail, password: candPass, portal: "admin" }, "10.20.0.3")
      );
      expect(portalRes.status).toBe(403);
      expect(portalRes.headers.get("set-cookie")).toBeNull();

      // IP-based throttling after 15 requests from same IP
      const floodIp = `10.20.99.${Math.floor(Math.random() * 200)}`;
      let lastStatus = 0;
      for (let i = 0; i < 16; i++) {
        const r = await loginPost(
          makeLoginReq({ email: `flood_${i}_${suffix}@example.com`, password: "BadPassword1" }, floodIp)
        );
        lastStatus = r.status;
      }
      expect(lastStatus).toBe(429);

      // Account-based throttling across rotating IPs
      const acctEmail = `rotating_${suffix}@example.com`;
      let acctStatus = 0;
      for (let i = 0; i < 11; i++) {
        const r = await loginPost(
          makeLoginReq({ email: acctEmail, password: "BadPassword1" }, `10.21.${i}.1`)
        );
        acctStatus = r.status;
      }
      expect(acctStatus).toBe(429);

      // Unauthenticated admin API call rejected
      mockCookieJar.clear();
      const adminApiRes = await adminUsersGet();
      expect(adminApiRes.status).toBe(401);
    } finally {
      await prisma.auditLog.deleteMany({ where: { entityId: cand.id } });
      await prisma.user.delete({ where: { id: cand.id } });
      const provider = getRateLimitProvider();
      if (provider instanceof InMemoryRateLimitProvider) {
        provider.clear();
      }
    }
  });

  it("revokes and expires sessions cleanly", async () => {
    const prisma = getPrismaClient();
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const user = await prisma.user.create({
      data: {
        email: `sess_admin_${suffix}@example.com`,
        name: "Session Admin",
        passwordHash: hashPassword("SessStrong#Pass1"),
        role: "ADMIN",
        accountStatus: "ACTIVE",
      },
    });

    try {
      const created = await createUserSession(user.id, { ipAddress: "127.0.0.1" });
      const resolved = await resolveSessionToken(created.rawToken);
      expect(resolved?.role).toBe("ADMIN");

      // Revoke session (logout)
      await revokeSessionById(created.sessionId, user.id);
      expect(await resolveSessionToken(created.rawToken)).toBeNull();

      // Expired session rejected
      const expired = await createUserSession(user.id);
      await prisma.userSession.update({
        where: { id: expired.sessionId },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      expect(await resolveSessionToken(expired.rawToken)).toBeNull();
    } finally {
      await prisma.userSession.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });

  it("fails closed when distributed rate limiting is enabled without Redis and supports Redis REST adapter", async () => {
    const prevBackend = process.env.RATE_LIMIT_BACKEND;
    const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
    const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;

    try {
      process.env.RATE_LIMIT_BACKEND = "distributed";
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;

      const failClosed = await consumeRateLimitAsync("test:dist", 5, 60_000);
      expect(failClosed.allowed).toBe(false);
      expect(failClosed.backend).toBe("distributed");

      // Mocked Redis REST adapter
      const mockFetch = vi.fn(async (url: string | URL | Request) => {
        const u = String(url);
        if (u.endsWith("/pipeline")) {
          return new Response(JSON.stringify([{ result: 1 }, { result: -1 }]), { status: 200 });
        }
        return new Response(JSON.stringify({ result: 1 }), { status: 200 });
      }) as unknown as typeof fetch;

      const redisProvider = new UpstashRedisRestRateLimitProvider(
        "https://redis.example.test",
        "token",
        mockFetch
      );
      const okRes = await redisProvider.consumeAsync("auth:login:ip:1.2.3.4", 15, 60_000);
      expect(okRes.allowed).toBe(true);
      expect(okRes.backend).toBe("distributed");
      expect(okRes.remaining).toBe(14);
    } finally {
      if (prevBackend === undefined) delete process.env.RATE_LIMIT_BACKEND;
      else process.env.RATE_LIMIT_BACKEND = prevBackend;
      if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
      else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
      if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
      else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    }
  });
});
