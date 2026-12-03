// @vitest-environment node
import "dotenv/config";
import { describe, expect, it } from "vitest";
import { DEV_FALLBACK_AUTH_SECRET, validateEnvironment } from "../lib/env";
import {
  InMemoryRateLimitProvider,
  UnconfiguredDistributedRateLimitProvider,
} from "../lib/rateLimit";
import {
  buildJobPostingJsonLd,
  buildRecruitmentMetadata,
  safeSerializeJsonLd,
} from "../lib/seo";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import nextConfig from "../../next.config";

describe("Batch 10 — SEO, Env Validation, Security Headers & Rate Limiting", () => {
  it("validates production environment variables and rejects insecure defaults without leaking secrets", () => {
    const badProd = validateEnvironment({
      NODE_ENV: "production",
      DATABASE_URL: "",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      AUTH_SECRET: DEV_FALLBACK_AUTH_SECRET,
      NEXT_PUBLIC_PROTOTYPE_MODE: "true",
    });
    expect(badProd.valid).toBe(false);
    expect(badProd.errors.length).toBeGreaterThanOrEqual(3);
    expect(badProd.errors.join(" ")).not.toContain(DEV_FALLBACK_AUTH_SECRET);

    const goodProd = validateEnvironment({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@db.example.com:5432/examprofile?sslmode=require",
      NEXT_PUBLIC_APP_URL: "https://examprofile.in",
      AUTH_SECRET: "a".repeat(48),
      NEXT_PUBLIC_PROTOTYPE_MODE: "false",
      RATE_LIMIT_BACKEND: "memory",
    });
    expect(goodProd.valid).toBe(true);
    expect(goodProd.errors).toEqual([]);
    expect(goodProd.appUrl).toBe("https://examprofile.in");
  });

  it("enforces rate limits and fails closed when distributed backend is unconfigured", () => {
    const limiter = new InMemoryRateLimitProvider();
    const r1 = limiter.consume("ip:1", 2, 60_000);
    const r2 = limiter.consume("ip:1", 2, 60_000);
    const r3 = limiter.consume("ip:1", 2, 60_000);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);

    const dist = new UnconfiguredDistributedRateLimitProvider();
    const failClosed = dist.consume("ip:1", 10, 60_000);
    expect(failClosed.allowed).toBe(false);
    expect(failClosed.error).toContain("not configured");
  });

  it("configures production security headers in next.config.ts", async () => {
    const headerRules = await nextConfig.headers!();
    expect(headerRules.length).toBeGreaterThanOrEqual(1);
    const keys = headerRules[0].headers.map((h) => h.key);
    expect(keys).toContain("X-Content-Type-Options");
    expect(keys).toContain("Referrer-Policy");
    expect(keys).toContain("X-Frame-Options");
    expect(keys).toContain("Permissions-Policy");
    expect(keys).toContain("Content-Security-Policy");
  });

  it("generates robots.txt rules, PostgreSQL sitemap entries, unique metadata, and safe JSON-LD", async () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.disallow).toContain("/admin");
    expect(rule.disallow).toContain("/api/");
    expect(r.sitemap).toMatch(/\/sitemap\.xml$/);

    const sm = await sitemap();
    expect(sm.length).toBeGreaterThan(6);
    expect(sm.some((e) => e.url.endsWith("/jobs/ssc-cgl-2026"))).toBe(true);
    expect(sm.some((e) => e.url.includes("/admin"))).toBe(false);

    const missingMeta = buildRecruitmentMetadata(null, "https://examprofile.in");
    expect(missingMeta.robots).toEqual({ index: false, follow: false });

    const validMeta = buildRecruitmentMetadata(
      {
        slug: "ssc-cgl-2026",
        title: "SSC CGL 2026",
        year: 2026,
        summary: "Combined Graduate Level Examination",
        department: "Central",
        state: "All India",
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        isDemoData: true,
        notificationDate: new Date("2026-01-01T00:00:00Z"),
        applicationEnd: new Date("2026-12-31T00:00:00Z"),
        examination: {
          shortName: "SSC CGL",
          name: "SSC CGL",
          organization: { shortName: "SSC", name: "Staff Selection Commission" },
        },
      },
      "https://examprofile.in"
    );
    expect(validMeta.alternates?.canonical).toBe("https://examprofile.in/jobs/ssc-cgl-2026");

    // Demo data must NOT emit JobPosting JSON-LD
    expect(
      buildJobPostingJsonLd(
        {
          slug: "ssc-cgl-2026",
          title: "SSC CGL 2026",
          year: 2026,
          summary: "Demo",
          department: "Central",
          state: "All India",
          status: "ACTIVE",
          verificationStatus: "VERIFIED",
          isDemoData: true,
          notificationDate: new Date("2026-01-01T00:00:00Z"),
          applicationEnd: new Date("2027-12-31T00:00:00Z"),
        },
        "https://examprofile.in"
      )
    ).toBeNull();

    // JSON-LD escapes script-breaking characters
    const serialized = safeSerializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c");
  });
});
