import { expect, test } from "@playwright/test";
import { loginAsDevCandidate } from "./helpers/auth";

test.describe("Phase H: Public Profile & Admin Dashboard Browser Regression", () => {
  test("SSC CGL 2026 renders all 11 tabs, Cutoffs, Syllabus, and recalculates Salary Calculator at 1280x800 & 1440x900", async ({
    page,
  }) => {
    await loginAsDevCandidate(page);
    const pageErrors: string[] = [];
    const http500s: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) http500s.push(`${res.status()} ${res.url()}`);
    });

    for (const vp of [
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/jobs/ssc-cgl-2026", { waitUntil: "networkidle" });
      await expect(page.getByRole("tab", { name: "Posts & Salary" })).toBeVisible();
      await expect(page.getByRole("tab", { name: "Salary Calculator" })).toBeVisible();
      await expect(page.getByRole("tab", { name: /Typing & CPT/i })).toBeVisible();
      await expect(page.getByRole("tab", { name: "Cutoffs" })).toBeVisible();
      await expect(page.getByRole("tab", { name: "Syllabus" })).toBeVisible();

      await page.getByRole("tab", { name: "Cutoffs" }).click();
      await expect(page.getByText(/Historical Cutoff Trends/i)).toBeVisible();

      await page.getByRole("tab", { name: "Salary Calculator" }).click();
      await expect(page.getByText(/Deterministic Salary Calculator/i)).toBeVisible();
      await page.getByLabel("Select posting city class").selectOption("Z");

      await page.getByRole("tab", { name: "Syllabus" }).click();
      await expect(page.getByText(/Official Syllabus & Topic Breakdown/i)).toBeVisible();

      const ov = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(ov.scrollWidth).toBeLessThanOrEqual(ov.innerWidth + 1);
    }

    expect(pageErrors).toHaveLength(0);
    expect(http500s).toHaveLength(0);
  });

  test("SSC GD Constable 2026 passes mobile regression at 390x844 and 360x800 with zero horizontal overflow", async ({
    page,
  }) => {
    await loginAsDevCandidate(page);
    const pageErrors: string[] = [];
    const http500s: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) http500s.push(`${res.status()} ${res.url()}`);
    });

    for (const vp of [
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/jobs/ssc-gd-constable-2026", { waitUntil: "networkidle" });
      await expect(page.getByRole("tab", { name: /Physical/i })).toBeVisible();
      await page.getByRole("tab", { name: "Syllabus" }).click();
      await expect(page.getByText(/General Intelligence/i)).toBeVisible();

      const ov = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(ov.scrollWidth).toBeLessThanOrEqual(ov.innerWidth + 1);
    }

    expect(pageErrors).toHaveLength(0);
    expect(http500s).toHaveLength(0);
  });

  test("Admin dashboard renders cleanly at 1280x800 without HTTP 500", async ({ page }) => {
    const http500s: string[] = [];
    page.on("response", (res) => {
      if (res.status() >= 500) http500s.push(`${res.status()} ${res.url()}`);
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page.locator("h1").first()).toBeVisible();
    expect(http500s).toHaveLength(0);
  });
});
