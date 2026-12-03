import { expect, test } from "@playwright/test";
import { loginAsDevCandidate } from "./helpers/auth";

const PUBLIC_RECRUITMENT_SLUGS = [
  "ssc-cgl-2026",
  "ssc-gd-constable-2026",
  "rrb-alp-2026",
  "rrb-ntpc-graduate-2026",
  "upsc-cse-2026",
  "bihar-police-constable-2026",
  "bpsc-tre-4-teacher-2026",
];

test.describe("Batch 10 — SEO, Security Headers & Public Recruitment Regression", () => {
  test("serves robots.txt, sitemap.xml, security headers, dynamic metadata, and admin noindex", async ({
    page,
    request,
  }) => {
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Disallow: /admin");
    expect(robotsTxt).toContain("Disallow: /api/");
    expect(robotsTxt).toContain("Sitemap:");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/jobs/ssc-cgl-2026");
    expect(sitemapXml).toContain("/jobs/rrb-alp-2026");
    expect(sitemapXml).toContain("/jobs/upsc-cse-2026");
    expect(sitemapXml).not.toContain("/admin");

    const homeRes = await page.goto("/");
    expect(homeRes?.status()).toBe(200);
    const headers = homeRes?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");

    await loginAsDevCandidate(page);
    await page.goto("/jobs/ssc-cgl-2026");
    await expect(page).toHaveTitle(/SSC/i);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toContain("/jobs/ssc-cgl-2026");
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute("content");
    expect(ogTitle).toBeTruthy();

    await page.goto("/admin");
    const adminRobots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(adminRobots).toContain("noindex");
  });

  test("renders all 7 core public recruitment profiles cleanly on desktop (1280x800) and mobile (390x844)", async ({
    page,
  }) => {
    await loginAsDevCandidate(page);
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
    });

    for (const slug of PUBLIC_RECRUITMENT_SLUGS) {
      await page.setViewportSize({ width: 1280, height: 800 });
      const res = await page.goto(`/jobs/${slug}`);
      expect(res?.status(), `Desktop HTTP status for ${slug}`).toBe(200);
      await expect(page.getByRole("tablist")).toBeVisible();

      await page.setViewportSize({ width: 390, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Mobile horizontal overflow for ${slug}`).toBe(false);
    }

    expect(serverErrors).toEqual([]);
  });
});
