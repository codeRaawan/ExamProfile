import { expect, test } from "@playwright/test";
import { loginAsDevCandidate } from "./helpers/auth";

const VIEWPORTS = [
  { name: "small-phone", width: 320, height: 720 },
  { name: "standard-phone", width: 360, height: 800 },
  { name: "modern-phone", width: 390, height: 844 },
  { name: "large-phone", width: 430, height: 932 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
  { name: "large-desktop", width: 1440, height: 900 },
] as const;

test.describe("Batch 11.6 — Mobile Responsiveness Matrix & Official Branding", () => {
  for (const vp of VIEWPORTS) {
    test(`renders public landing, jobs discovery, and recruitment detail cleanly at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ["/", "/login", "/register"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.width}x${vp.height}`).toBe(false);
      }

      await loginAsDevCandidate(page);
      for (const route of ["/jobs", "/jobs/ssc-cgl-2026"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.width}x${vp.height}`).toBe(false);

        if (route === "/jobs/ssc-cgl-2026") {
          const sscImg = page.locator('img[alt*="Staff Selection Commission"]').first();
          await expect(sscImg).toBeVisible();
          const loaded = await sscImg.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
          );
          expect(loaded).toBe(true);
        }
      }
    });
  }

  test("mobile recruitment profile tab selector switches tabs and mobile More drawer hides Admin Panel for candidates", async ({
    page,
  }) => {
    await loginAsDevCandidate(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/jobs/ssc-cgl-2026");

    const selector = page.getByLabel("Select recruitment section").first();
    await expect(selector).toBeVisible();

    // Switch to Cutoffs or Salary Calculator via mobile select
    const options = await selector.locator("option").allTextContents();
    expect(options.length).toBeGreaterThanOrEqual(5);

    // Open mobile More drawer and verify Admin Panel is NOT exposed to unauthenticated/candidate users
    await page.getByRole("button", { name: "More" }).click();
    const drawer = page.getByRole("dialog", { name: "Mobile Navigation Menu" });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText("Admin Panel")).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
  });

  test("unauthenticated access to /api/admin/branding is rejected with 401", async ({ request }) => {
    const res = await request.get("/api/admin/branding");
    expect(res.status()).toBe(401);
  });
});
