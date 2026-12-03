import "dotenv/config";
import { expect, test } from "@playwright/test";
import { getPrismaClient } from "../src/lib/db/prisma";
import { createUserSession, SESSION_COOKIE_NAME } from "../src/lib/auth/session";
import { hashPassword } from "../src/lib/auth/password";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_ADMIN_ID = `e2e-b7-admin-${SUFFIX}`;
const TEST_ORG_ID = `e2e-b7-org-${SUFFIX}`;
const TEST_EXAM_ID = `e2e-b7-exam-${SUFFIX}`;
const TEST_REC_ID = `e2e-b7-rec-${SUFFIX}`;
const TEST_BL_APPROVE_ID = `e2e-b7-bl-app-${SUFFIX}`;
const TEST_BL_REJECT_ID = `e2e-b7-bl-rej-${SUFFIX}`;

let rawSessionToken = "";

const prisma = getPrismaClient();

test.describe("Phase B: Real-Browser Admin Manual Verification Queue", () => {
  test.beforeAll(async () => {
    const passwordHash = await hashPassword("Batch7TestPass!2026");
    await prisma.user.create({
      data: {
        id: TEST_ADMIN_ID,
        name: "Batch 7 Test Admin",
        email: `e2e-b7-${SUFFIX}@examprofile.test`,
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
        slug: `e2e-b7-org-${SUFFIX}`,
        name: "E2E Batch 7 Commission",
        shortName: "EB7C",
        type: "Central Commission",
        website: "https://ssc.gov.in",
        description: "Isolated E2E Batch 7 org",
      },
    });
    await prisma.examination.create({
      data: {
        id: TEST_EXAM_ID,
        organizationId: TEST_ORG_ID,
        slug: `e2e-b7-exam-${SUFFIX}`,
        name: "E2E Batch 7 Exam",
        shortName: "EB7E",
        category: "SSC",
        frequency: "Annual",
        description: "Isolated E2E Batch 7 exam",
      },
    });
    await prisma.recruitment.create({
      data: {
        id: TEST_REC_ID,
        examinationId: TEST_EXAM_ID,
        slug: `e2e-b7-rec-${SUFFIX}`,
        title: `E2E Batch 7 Recruitment ${SUFFIX}`,
        year: 2026,
        advtNumber: "EB7-01/2026",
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
        summary: "Isolated E2E Batch 7 recruitment",
        verificationStatus: "UNVERIFIED",
      },
    });
    await prisma.researchBacklogItem.createMany({
      data: [
        {
          id: TEST_BL_APPROVE_ID,
          dedupeKey: `e2e-b7-dedupe-app-${SUFFIX}`,
          recruitmentId: TEST_REC_ID,
          informationCategory: "C_PostVacancy",
          missingField: "vacancy.ur",
          reason: "E2E Batch 7 approval flow test",
          officialSourceUrl: "https://ssc.gov.in/e2e-b7-notice.pdf",
          status: "PENDING_RESEARCH",
        },
        {
          id: TEST_BL_REJECT_ID,
          dedupeKey: `e2e-b7-dedupe-rej-${SUFFIX}`,
          recruitmentId: TEST_REC_ID,
          informationCategory: "C_PostVacancy",
          missingField: "vacancy.obc",
          reason: "E2E Batch 7 rejection flow test",
          officialSourceUrl: "https://ssc.gov.in/e2e-b7-notice.pdf",
          status: "PENDING_RESEARCH",
        },
      ],
    });
  });

  test.afterAll(async () => {
    await prisma.auditLog.deleteMany({ where: { actorId: TEST_ADMIN_ID } });
    const provs = await prisma.fieldProvenance.findMany({
      where: { recruitmentId: TEST_REC_ID },
      select: { id: true },
    });
    if (provs.length > 0) {
      await prisma.fieldProvenanceHistory.deleteMany({
        where: { provenanceId: { in: provs.map((p) => p.id) } },
      });
      await prisma.fieldProvenance.deleteMany({ where: { recruitmentId: TEST_REC_ID } });
    }
    await prisma.officialSource.deleteMany({ where: { recruitmentId: TEST_REC_ID } });
    await prisma.researchBacklogItem.deleteMany({
      where: { id: { in: [TEST_BL_APPROVE_ID, TEST_BL_REJECT_ID] } },
    });
    await prisma.recruitment.deleteMany({ where: { id: TEST_REC_ID } });
    await prisma.examination.deleteMany({ where: { id: TEST_EXAM_ID } });
    await prisma.organization.deleteMany({ where: { id: TEST_ORG_ID } });
    await prisma.userSession.deleteMany({ where: { userId: TEST_ADMIN_ID } });
    await prisma.user.deleteMany({ where: { id: TEST_ADMIN_ID } });
    await prisma.$disconnect();
  });

  test("unauthenticated user sees clean 401 notice on /admin/verification-queue", async ({
    page,
  }) => {
    const http500s: string[] = [];
    page.on("response", (res) => {
      if (res.status() >= 500) http500s.push(`${res.status()} ${res.url()}`);
    });

    await page.goto("/admin/verification-queue", { waitUntil: "networkidle" });
    await expect(page.getByText(/Authentication is required/i)).toBeVisible();
    expect(http500s).toHaveLength(0);
  });

  test("authenticated admin searches, submits, approves, rejects, and passes mobile overflow checks", async ({
    context,
    page,
  }) => {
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

    const pageErrors: string[] = [];
    const http500s: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) http500s.push(`${res.status()} ${res.url()}`);
    });

    await page.goto("/admin/verification-queue", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Manual Research & Verification Queue/i })).toBeVisible();

    // Search for our isolated test recruitment
    const searchInput = page.getByLabel("Search verification queue");
    await searchInput.fill(SUFFIX);
    await expect(page.getByText(`E2E Batch 7 Recruitment ${SUFFIX}`).first()).toBeVisible();

    // 1. Submit and Approve first item (vacancy.ur)
    const approveCard = page.locator("div.p-4", { hasText: "vacancy.ur" }).first();
    await approveCard.getByRole("button", { name: "Submit Manual Value" }).click();
    await approveCard.getByPlaceholder(/Verified Value/i).fill("UR 45");
    await approveCard.getByPlaceholder(/Official Document/i).fill("Notice EB7-01/2026 Table 1");
    await approveCard.getByPlaceholder(/Verification notes/i).fill("Manually checked Table 1");
    await approveCard.getByRole("button", { name: "Submit for Review" }).click();

    await expect(page.getByText(/Submitted "vacancy\.ur" for review/i)).toBeVisible();

    const submittedApproveCard = page.locator("div.p-4", { hasText: "vacancy.ur" }).first();
    await submittedApproveCard.getByPlaceholder(/Review notes/i).fill("Approved in E2E Batch 7");
    await submittedApproveCard.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText(/Approved and recorded FieldProvenance/i)).toBeVisible();

    // 2. Submit and Reject second item (vacancy.obc)
    const rejectCard = page.locator("div.p-4", { hasText: "vacancy.obc" }).first();
    await rejectCard.getByRole("button", { name: "Submit Manual Value" }).click();
    await rejectCard.getByPlaceholder(/Verified Value/i).fill("OBC 25");
    await rejectCard.getByPlaceholder(/Official Document/i).fill("Notice EB7-01/2026 Table 1");
    await rejectCard.getByPlaceholder(/Verification notes/i).fill("Manually checked Table 1");
    await rejectCard.getByRole("button", { name: "Submit for Review" }).click();

    await expect(page.getByText(/Submitted "vacancy\.obc" for review/i)).toBeVisible();

    const submittedRejectCard = page.locator("div.p-4", { hasText: "vacancy.obc" }).first();
    await submittedRejectCard.getByPlaceholder(/Review notes/i).fill("Needs category footnote");
    await submittedRejectCard.getByRole("button", { name: "Reject" }).click();
    await expect(page.getByText(/Rejected and returned to queue/i)).toBeVisible();

    // 3. Mobile viewport checks (390x844 and 360x800)
    for (const vp of [
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      const ov = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(ov.scrollWidth).toBeLessThanOrEqual(ov.innerWidth + 1);
    }

    expect(pageErrors).toHaveLength(0);
    expect(http500s).toHaveLength(0);
  });
});
