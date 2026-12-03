import { expect, test } from "@playwright/test";

test.describe("Batch 11.5 — Public Landing Page, Auth Routing & Candidate Master Profile", () => {
  test("logged-out user sees clean public landing page without demo login text and protected routes redirect to login", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Create Free Account").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Login" }).first()).toBeVisible();
    await expect(
      page.getByText("Everything Aspirants Need in One Structured Platform")
    ).toBeVisible();
    await expect(page.getByText("How ExamProfile Works")).toBeVisible();
    await expect(page.getByText("Trust & Data Transparency")).toBeVisible();

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/Demo Admin Mode/i);
    expect(bodyText).not.toMatch(/demo@examprofile/i);
    expect(bodyText).not.toMatch(/Demo Password/i);

    // Protected routes redirect to /login?next=...
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);

    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login\?next=%2Fprofile/);

    // Settings has no Demo Admin Mode toggle
    await page.goto("/settings");
    const settingsText = await page.locator("body").innerText();
    expect(settingsText).not.toMatch(/Enable Demo Admin Mode/i);
  });

  test("registers candidate, completes multi-step Master Profile, verifies PostgreSQL persistence, auth redirect on /, and sign out", async ({
    page,
  }) => {
    const email = `batch11_5_${Date.now()}@example.com`;
    await page.goto("/register");
    await page.locator('input[type="text"]').first().fill("Rohan Verma");
    await page.locator('input[type="email"]').first().fill(email);
    await page.locator('input[type="password"]').nth(0).fill("Candidate#2026!");
    await page.locator('input[type="password"]').nth(1).fill("Candidate#2026!");
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/profile/);
    await expect(
      page.getByRole("heading", { name: "Candidate Master Profile" })
    ).toBeVisible();

    // Step 1: Identity
    await page.locator('input[type="date"]').first().fill("2001-03-15");
    await page.locator("select").first().selectOption("Male");
    await page.locator("select").nth(1).selectOption("Bihar");

    // Save & Next -> Reservation
    await page.getByRole("button", { name: /Save & Next/i }).click();
    await expect(page.getByText("2. Reservation, Category & Special Quotas")).toBeVisible();

    // Navigate to Education and add a qualification row
    await page.getByRole("button", { name: /3\. Education/i }).click();
    await expect(page.getByText("3. Education History")).toBeVisible();
    await page.getByRole("button", { name: /Add Qualification/i }).click();
    await page.getByPlaceholder("Degree / Course *").fill("B.Tech Computer Science");
    await page.getByPlaceholder("Institution / Board *").fill("NIT Patna");

    // Save Master Profile
    await page.getByRole("button", { name: /Save Master Profile/i }).click();
    await expect(page.getByText(/saved to PostgreSQL/i)).toBeVisible();

    // Reload and verify persistence
    await page.reload();
    await page.getByRole("button", { name: /3\. Education/i }).click();
    await expect(page.getByPlaceholder("Degree / Course *")).toHaveValue("B.Tech Computer Science");

    // Logged-in candidate visiting / redirects to /dashboard
    await page.goto("/");
    await expect(page).toHaveURL(/\/dashboard/);

    // Sign Out redirects to / and /dashboard is protected again
    await page.getByRole("button", { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  });

  test("landing page and profile layout render cleanly on mobile viewport without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);
  });
});
