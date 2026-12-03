import "dotenv/config";
import { expect, test } from "@playwright/test";
import { getPrismaClient } from "../src/lib/db/prisma";
import { createUserSession, SESSION_COOKIE_NAME } from "../src/lib/auth/session";
import { hashPassword } from "../src/lib/auth/password";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_ADMIN_ID = `e2e-vtab-admin-${SUFFIX}`;
const TEST_ORG_ID = `e2e-vtab-org-${SUFFIX}`;
const TEST_EXAM_ID = `e2e-vtab-exam-${SUFFIX}`;
const TEST_REC_ID = `e2e-vtab-rec-${SUFFIX}`;

let rawSessionToken = "";
const prisma = getPrismaClient();

test.describe("Visual Custom Tab Editor E2E", () => {
  test.beforeAll(async () => {
    const passwordHash = await hashPassword("VisualTabPass!2026");
    await prisma.user.create({
      data: {
        id: TEST_ADMIN_ID,
        name: "Visual Tab Test Admin",
        email: `e2e-vtab-${SUFFIX}@examprofile.test`,
        passwordHash,
        role: "SUPER_ADMIN",
        accountStatus: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
    });
    const session = await createUserSession(TEST_ADMIN_ID);
    rawSessionToken = session.rawToken;

    await prisma.organization.create({
      data: {
        id: TEST_ORG_ID,
        slug: `e2e-vtab-org-${SUFFIX}`,
        name: "E2E Visual Tab Commission",
        shortName: "EVTC",
        type: "Central Commission",
        website: "https://ssc.gov.in",
        description: "Isolated E2E Visual Tab org",
      },
    });
    await prisma.examination.create({
      data: {
        id: TEST_EXAM_ID,
        organizationId: TEST_ORG_ID,
        slug: `e2e-vtab-exam-${SUFFIX}`,
        name: "E2E Visual Tab Exam",
        shortName: "EVTE",
        category: "SSC",
        frequency: "Annual",
        description: "Isolated E2E Visual Tab exam",
      },
    });
    await prisma.recruitment.create({
      data: {
        id: TEST_REC_ID,
        examinationId: TEST_EXAM_ID,
        slug: `e2e-vtab-rec-${SUFFIX}`,
        title: `E2E Visual Tab Recruitment ${SUFFIX}`,
        year: 2026,
        advtNumber: "EVTE-01/2026",
        department: "Central",
        state: "All India",
        status: "ACTIVE",
        notificationDate: new Date("2026-01-01T00:00:00Z"),
        applicationStart: new Date("2026-01-02T00:00:00Z"),
        applicationEnd: new Date("2026-02-01T00:00:00Z"),
        examDateText: "May 2026",
        totalVacancies: 100,
        payLevel: "Level 7",
        basicPay: 44900,
        estimatedGross: 78000,
        estimatedInHand: 69000,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        summary: "Isolated E2E Visual Tab recruitment",
        verificationStatus: "UNVERIFIED",
      },
    });
  });

  test.afterAll(async () => {
    await prisma.recruitmentProfileConfiguration.deleteMany({
      where: { recruitmentId: TEST_REC_ID },
    });
    await prisma.auditLog.deleteMany({ where: { actorId: TEST_ADMIN_ID } });
    await prisma.recruitment.deleteMany({ where: { id: TEST_REC_ID } });
    await prisma.examination.deleteMany({ where: { id: TEST_EXAM_ID } });
    await prisma.organization.deleteMany({ where: { id: TEST_ORG_ID } });
    await prisma.userSession.deleteMany({ where: { userId: TEST_ADMIN_ID } });
    await prisma.user.deleteMany({ where: { id: TEST_ADMIN_ID } });
    await prisma.$disconnect();
  });

  test("full visual custom tab creation, table editing, JSON sync, invalid JSON resilience, save & publish", async ({
    page,
    context,
  }) => {
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
    });

    await context.addCookies([
      {
        name: SESSION_COOKIE_NAME,
        value: rawSessionToken,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/admin/studio/editor?cycle=${encodeURIComponent(TEST_REC_ID)}`);

    await expect(page.getByLabel("3. Recruitment Cycle")).toHaveValue(TEST_REC_ID, { timeout: 15000 });
    await expect(page.getByRole("tabpanel")).toContainText(`E2E Visual Tab Recruitment ${SUFFIX}`, { timeout: 15000 });
    await expect(page.getByRole("button", { name: "Tab", exact: true })).toBeVisible();

    // 1. Create custom tab
    await page.getByRole("button", { name: "Tab", exact: true }).click();

    // 2. Rename tab & edit slug in Visual Editor
    const tabTitleInput = page.getByLabel("Tab Title");
    await expect(tabTitleInput).toHaveValue("Custom Tab");
    await tabTitleInput.fill("Physical Standards");

    const tabSlugInput = page.getByLabel("Tab Slug");
    await tabSlugInput.fill("physical-standards");

    // 3. Add a section & rename it to Height Requirements
    await page.getByRole("button", { name: "Section", exact: true }).click();
    const sectionTitleInput = page.getByLabel("Section Title");
    await sectionTitleInput.fill("Height Requirements");

    // 4. Add a text component & edit paragraph
    await page.getByRole("button", { name: "+ text", exact: true }).click();
    const paraInput = page.getByLabel("Paragraph 1");
    await paraInput.fill("Minimum height 170 cm for UR male candidates.");

    // 5. Add a table component & edit column/cell
    await page.getByRole("button", { name: "+ table", exact: true }).click();
    await page.getByLabel("Column 1 label").fill("Category");
    await page.getByLabel("Row 1 Category").fill("UR Male");

    // 6. Verify Live Preview updates immediately
    const previewPanel = page.getByRole("tabpanel");
    await expect(previewPanel).toContainText("Height Requirements");
    await expect(previewPanel).toContainText("Minimum height 170 cm for UR male candidates.");
    await expect(previewPanel).toContainText("UR Male");

    // 7. Switch to Canonical JSON, verify sync, and edit via JSON
    await page.getByRole("button", { name: "Canonical JSON" }).click();
    const jsonArea = page.getByLabel("Canonical DRPE JSON");
    const validJson = await jsonArea.inputValue();
    expect(validJson).toContain("Physical Standards");
    expect(validJson).toContain("physical-standards");

    const jsonObj = JSON.parse(validJson);
    const customTab = jsonObj.layout.tabs.find((t: { slug: string }) => t.slug === "physical-standards");
    expect(customTab).toBeTruthy();
    customTab.title = "Physical Standards JSON";
    const jsonUpdated = JSON.stringify(jsonObj, null, 2);
    await jsonArea.click();
    await jsonArea.fill(jsonUpdated);
    await jsonArea.press("End");
    await jsonArea.press(" ");
    await jsonArea.press("Backspace");
    await expect(jsonArea).toHaveValue(jsonUpdated);
    await expect(page.getByText(/Validation: ✅ Valid/)).toBeVisible();
    await expect(page.getByRole("tab", { name: "Physical Standards JSON" })).toBeVisible();

    await page.getByRole("button", { name: "Visual Editor" }).click();
    await expect(page.getByLabel("Tab Title")).toHaveValue("Physical Standards JSON");

    // 8. Enter invalid JSON and verify last valid state remains intact
    await page.getByRole("button", { name: "Canonical JSON" }).click();
    await jsonArea.fill("{ broken json ");
    await expect(page.getByText(/Invalid JSON draft detected/i)).toBeVisible();
    await page.getByRole("button", { name: "Visual Editor" }).click();
    await expect(page.getByLabel("Tab Title")).toHaveValue("Physical Standards JSON");

    // Restore valid JSON
    await page.getByRole("button", { name: "Canonical JSON" }).click();
    await jsonArea.click();
    await jsonArea.fill(jsonUpdated);
    await jsonArea.press("End");
    await jsonArea.press(" ");
    await jsonArea.press("Backspace");
    await expect(jsonArea).toHaveValue(jsonUpdated);
    await expect(page.getByText(/Validation: ✅ Valid/)).toBeVisible();
    await expect(page.getByRole("tab", { name: "Physical Standards JSON" })).toBeVisible();

    // 9. Save Draft, verify Version History, and Publish
    await page.getByLabel("Change summary for version history").fill("Added Physical Standards custom tab");
    await page.getByRole("button", { name: "Save Draft" }).click();
    await expect(page.getByText(/Saved draft v1 to PostgreSQL/i)).toBeVisible();
    await expect(page.getByText(/Version History \(1\)/i)).toBeVisible();

    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByText(/Action "publish" succeeded/i)).toBeVisible();

    // 10. Reload and verify persistence & unrelated tabs intact
    await page.reload();
    await expect(page.getByText("Physical Standards JSON").first()).toBeVisible();
    await expect(page.getByText("Overview").first()).toBeVisible();

    // 11. Check 1440x900 desktop and 390x844 & 360x800 mobile overflow
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(false);
    }

    expect(serverErrors).toEqual([]);
  });
});
