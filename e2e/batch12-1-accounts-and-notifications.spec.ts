import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

function readDevCreds() {
  const p = path.join(process.cwd(), ".env.local");
  const out: Record<string, string> = {};
  if (fs.existsSync(p)) {
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const idx = line.indexOf("=");
      if (idx > 0) {
        out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }
  }
  return out;
}

test.describe("Batch 12.1 — Account Access & Personalized Notifications E2E", () => {
  test("unauthenticated visitor to /notifications redirects to /login?next=%2Fnotifications", async ({
    page,
  }) => {
    await page.goto("/notifications");
    await expect(page).toHaveURL(/\/login\?next=%2Fnotifications/);
  });

  test("Demo Candidate logs in, views /notifications on desktop & mobile, and cannot access /admin", async ({
    page,
  }) => {
    const creds = readDevCreds();
    await page.goto("/login");
    await page.getByLabel("Email").fill(creds.DEV_CANDIDATE_EMAIL);
    await page.getByLabel("Password").fill(creds.DEV_CANDIDATE_PASSWORD);
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });

    // Demo Candidate cannot access /admin
    await page.goto("/admin");
    await expect(page.getByText(/Admin authorization is required/i).first()).toBeVisible();

    // Open /notifications on desktop and mobile 360x800
    await page.goto("/notifications");
    await expect(
      page.getByRole("heading", { name: "Recruitment Notifications" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Notification Preferences" })
    ).toBeVisible();

    await page.setViewportSize({ width: 360, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);
  });

  test("Dev Admin logs in via /admin-login and accesses /admin, /admin/branding, and /admin/organizations", async ({
    page,
  }) => {
    const creds = readDevCreds();
    await page.goto("/admin-login");
    await page.getByLabel("Admin Email").fill(creds.DEV_ADMIN_EMAIL);
    await page.getByLabel("Password").fill(creds.DEV_ADMIN_PASSWORD);
    await page.getByRole("button", { name: /Sign In to Admin/i }).click();
    await expect(page).toHaveURL(/\/admin(?:\/|$)/, { timeout: 15000 });

    await page.goto("/admin/branding");
    await expect(
      page.getByRole("heading", { name: "Official Branding Registry" })
    ).toBeVisible();

    await page.goto("/admin/organizations");
    await expect(page).toHaveURL(/\/admin\/organizations/);
  });
});
