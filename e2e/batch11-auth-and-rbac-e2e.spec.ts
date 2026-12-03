import "dotenv/config";
import { expect, test } from "@playwright/test";
import { getPrismaClient } from "../src/lib/db/prisma";
import { SESSION_COOKIE_NAME } from "../src/lib/auth/session";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_EMAIL = `b11-e2e-${SUFFIX}@examprofile.test`;
const TEST_PASS = "Batch11AuthPass!2026";
const prisma = getPrismaClient();

test.describe("Batch 11 — Full Auth UI, Cookie Security & Candidate RBAC E2E", () => {
  test.afterAll(async () => {
    const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
    if (user) {
      await prisma.userSession.deleteMany({ where: { userId: user.id } });
      await prisma.userProfile.deleteMany({ where: { userId: user.id } });
      await prisma.auditLog.deleteMany({ where: { actorId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
    await prisma.$disconnect();
  });

  test("registers candidate, verifies httpOnly cookie, blocks /admin, tests duplicate registration, wrong password, and login", async ({
    page,
    context,
  }) => {
    // 1. Register via /register UI
    await page.goto("/register");
    await page.getByLabel("Full Name").fill("Batch 11 Candidate");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASS);
    await page.getByLabel("Confirm Password").fill(TEST_PASS);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/profile|\/dashboard/, { timeout: 15000 });

    // 2. Verify httpOnly cookie & zero sensitive tokens/passwords in storage
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === SESSION_COOKIE_NAME);
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);

    const storageDump = await page.evaluate(() => ({
      ls: JSON.stringify(localStorage),
      ss: JSON.stringify(sessionStorage),
    }));
    expect(storageDump.ls).not.toContain(TEST_PASS);
    expect(storageDump.ss).not.toContain(TEST_PASS);
    if (sessionCookie?.value) {
      expect(storageDump.ls).not.toContain(sessionCookie.value);
      expect(storageDump.ss).not.toContain(sessionCookie.value);
    }

    // 3. Ordinary candidate cannot access /admin
    await page.goto("/admin");
    await expect(page.getByText(/Admin authorization is required/i).first()).toBeVisible();

    // 4. Logout via browser fetch and verify /admin now shows Authentication is required
    await page.evaluate(() => fetch("/api/auth/logout", { method: "POST" }));
    await page.goto("/admin");
    await expect(page.getByText(/Authentication is required/i).first()).toBeVisible();

    // 5. Duplicate registration rejected
    await page.goto("/register");
    await page.getByLabel("Full Name").fill("Batch 11 Duplicate");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASS);
    await page.getByLabel("Confirm Password").fill(TEST_PASS);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /Create Account/i }).click();
    await expect(page.getByText(/already exists|already registered/i)).toBeVisible();

    // 6. Wrong password rejected on /login, then valid login succeeds
    await page.goto("/login");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill("WrongPass!999");
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page.getByText(/Invalid email or password/i)).toBeVisible();

    await page.getByLabel("Password").fill(TEST_PASS);
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
  });
});
