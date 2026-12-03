import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { loginAsDevCandidate } from "./helpers/auth";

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

test.describe("Strict Public Access Control & Admin Login Isolation", () => {
  test("logged-out visitor can access /, /login, /register with zero Admin Login links", async ({
    page,
  }) => {
    for (const route of ["/", "/login", "/register"]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`${route === "/" ? "/$" : route}`));
      await expect(page.locator('a[href="/admin-login"]')).toHaveCount(0);
      await expect(page.locator('a[href="/admin"]')).toHaveCount(0);
    }
  });

  test("logged-out visitor cannot access catalog, recruitment profiles, or candidate features", async ({
    page,
  }) => {
    for (const route of [
      "/jobs",
      "/jobs/ssc-cgl-2026",
      "/eligibility",
      "/calendar",
      "/dashboard",
      "/my-jobs",
      "/notifications",
      "/profile",
    ]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(route)}`));
    }
  });

  test("landing page has no Browse Public Catalog link and /jobs redirects to /login?next=%2Fjobs then returns after login", async ({
    page,
  }) => {
    const creds = readDevCreds();
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Browse Public Catalog/i })).toHaveCount(0);

    await page.goto("/jobs");
    await expect(page).toHaveURL(/\/login\?next=%2Fjobs/);

    await page.getByLabel("Email").fill(creds.DEV_CANDIDATE_EMAIL);
    await page.getByLabel("Password").fill(creds.DEV_CANDIDATE_PASSWORD);
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/jobs/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name: "Job Discovery Engine" })).toBeVisible();
  });

  test("forged or invalid session cookie is rejected server-side on /jobs and /dashboard", async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        name: "examprofile_session",
        value: "forged-invalid-session-token-12345",
        domain: "localhost",
        path: "/",
      },
    ]);

    await page.goto("/jobs");
    await expect(page).toHaveURL(/\/login\?next=%2Fjobs/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  });

  test("candidate cannot log in on /admin-login while admin succeeds", async ({ page }) => {
    const creds = readDevCreds();

    await page.goto("/admin-login");
    await page.getByLabel("Admin Email").fill(creds.DEV_CANDIDATE_EMAIL);
    await page.getByLabel("Password").fill(creds.DEV_CANDIDATE_PASSWORD);
    await page.getByRole("button", { name: /Sign In to Admin/i }).click();
    await expect(page.getByText(/Administrator role required/i)).toBeVisible();

    await page.getByLabel("Admin Email").fill(creds.DEV_ADMIN_EMAIL);
    await page.getByLabel("Password").fill(creds.DEV_ADMIN_PASSWORD);
    await page.getByRole("button", { name: /Sign In to Admin/i }).click();
    await expect(page).toHaveURL(/\/admin/, { timeout: 15000 });
  });

  test("Interested and Post Preference features are completely removed", async ({ page }) => {
    await loginAsDevCandidate(page);

    await page.goto("/my-jobs");
    await expect(page.getByRole("heading", { name: "My Jobs" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Watchlist/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Applied/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Interested/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Interested/ })).toHaveCount(0);
    await expect(page.locator('a[href*="/my-jobs/preferences"]')).toHaveCount(0);

    await page.goto("/jobs/ssc-cgl-2026");
    await expect(page.locator('a[href*="/my-jobs/preferences"]')).toHaveCount(0);

    await page.goto("/my-jobs/preferences");
    await expect(page.getByText("Tracked application record not found.").first()).toBeVisible();
    await expect(page.getByText(/Post Preference/i)).toHaveCount(0);
  });
});
