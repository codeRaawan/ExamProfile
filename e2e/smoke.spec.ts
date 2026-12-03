import { expect, test } from "@playwright/test";

test("Phase A Smoke Test: Chromium launches, renders home page, and captures screenshot", async ({
  page,
}, testInfo) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page).toHaveTitle(/ExamProfile/i);
  await expect(page.locator("body")).toContainText(/ExamProfile/i);

  await page.screenshot({ path: testInfo.outputPath("smoke-home.png"), fullPage: false });
  expect(pageErrors).toHaveLength(0);
});
