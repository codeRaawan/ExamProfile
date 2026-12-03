import { expect, test } from "@playwright/test";
import { loginAsDevCandidate } from "./helpers/auth";

test.describe("Batch 12 — Complete Product End-to-End Journeys", () => {
  test("Journey E: Public visitor browses landing page, footer info pages, and authenticated job discovery & profile tabs", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("Create Free Account").first()).toBeVisible();

    // Verify footer pages load cleanly
    for (const footerPath of ["/about", "/contact", "/settings/privacy", "/terms"]) {
      const res = await page.goto(footerPath);
      expect(res?.status()).toBeLessThan(400);
    }

    // Authenticate before accessing Job Discovery & Recruitment Detail
    await loginAsDevCandidate(page);
    await page.goto("/jobs");
    await page.getByPlaceholder(/Search by recruitment title/i).first().fill("SSC CGL");
    await expect(page.getByText("SSC Combined Graduate Level").first()).toBeVisible();

    // Open recruitment detail & inspect official source link
    await page.goto("/jobs/ssc-cgl-2026");
    await expect(page.getByRole("tab", { name: /Overview/i })).toBeVisible();
    await page.getByRole("tab", { name: /Important Dates/i }).click();
    await expect(page.getByText(/Application/i).first()).toBeVisible();
  });

  test("Journeys A, B & C: New candidate registers, saves profile, evaluates eligibility, bookmarks & tracks recruitment, logs out and logs back in", async ({
    page,
  }) => {
    const email = `batch12_e2e_${Date.now()}@example.com`;
    const pass = "Batch12Pass#2026!";

    // Journey A: Register -> /profile -> Save -> /dashboard
    await page.goto("/register");
    await page.locator('input[type="text"]').first().fill("Ananya Singh");
    await page.locator('input[type="email"]').first().fill(email);
    await page.locator('input[type="password"]').nth(0).fill(pass);
    await page.locator('input[type="password"]').nth(1).fill(pass);
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/profile/);
    await page.locator('input[type="date"]').first().fill("2000-08-20");
    await page.locator("select").first().selectOption("Female");
    await page.locator("select").nth(1).selectOption("Bihar");
    await page.getByRole("button", { name: /Save Master Profile/i }).click();
    await expect(page.getByText(/saved to PostgreSQL/i)).toBeVisible();

    // Navigate to Dashboard
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /Welcome back,/i })).toBeVisible();

    // Journey C: Eligibility evaluation page
    await page.goto("/eligibility");
    await expect(page.getByText(/Eligibility/i).first()).toBeVisible();

    // Journey B: Bookmark & Track recruitment from detail page -> consolidated My Jobs
    await page.goto("/jobs/ssc-cgl-2026");
    await page.getByRole("button", { name: /Save Job|Saved/i }).click();
    await page.getByRole("button", { name: /Track Application|View in My Jobs/i }).click();
    await expect(page).toHaveURL(/\/my-jobs/);
    await expect(page.getByRole("heading", { name: "My Jobs" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Applied/ })).toBeVisible();
    await page.getByRole("button", { name: /^All/ }).click();
    await expect(page.getByRole("heading", { name: /^Interested/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /^Watchlist/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tracker", exact: true })).toHaveCount(0);
    await expect(page.locator('a[href*="/my-jobs/preferences"]')).toHaveCount(0);

    // Sign out and log back in as returning candidate
    await page.getByRole("button", { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(pass);
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
  });
});
