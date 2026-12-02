// @vitest-environment node
import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  createExamination,
  createOrganisation,
  getPublishedDrpeProfileBySlug,
  importDrpeJson,
  saveDrpeDraft,
  transitionDrpeWorkflow,
} from "@/lib/db/repositories";
import { generateDrpeTemplate } from "@/features/recruitment-profile/lib/legacyAdapter";

const TAG = `e2e-${Date.now()}`;
const prisma = getPrismaClient();

describe("Admin Panel End-to-End Workflow (Org -> Exam -> Recruitment -> Studio -> Import -> Publish -> Rollback -> Audit)", () => {
  let orgId = "";
  let examId = "";
  let recId = "";
  const recSlug = `${TAG}-rec`;

  afterAll(async () => {
    if (recId) {
      await prisma.recruitmentProfileConfiguration.deleteMany({ where: { recruitmentId: recId } });
      await prisma.recruitment.deleteMany({ where: { id: recId } });
    }
    if (examId) {
      await prisma.examination.deleteMany({ where: { id: examId } });
    }
    if (orgId) {
      await prisma.organization.deleteMany({ where: { id: orgId } });
    }
    await prisma.$disconnect();
  });

  it("executes the full 19-step administrative lifecycle against PostgreSQL", async () => {
    const actor = { actorId: `${TAG}-superadmin`, actorRole: "SUPER_ADMIN" };

    // 1. Create Organisation
    const org = await createOrganisation(
      {
        name: `E2E Commission ${TAG}`,
        slug: `${TAG}-org`,
        shortName: `E2E-${TAG}`,
        type: "Central Commission",
        website: "https://e2e.gov.in",
        description: "End-to-end test organisation.",
      },
      actor
    );
    orgId = org.id;

    // 2. Create Examination under Organisation
    const exam = await createExamination(
      {
        organizationId: org.id,
        name: `E2E Combined Exam ${TAG}`,
        slug: `${TAG}-exam`,
        shortName: `E2E-EX-${TAG}`,
        category: "SSC",
        description: "End-to-end test examination.",
        frequency: "Annual",
      },
      actor
    );
    examId = exam.id;

    // 3. Create Recruitment Cycle
    const rec = await prisma.recruitment.create({
      data: {
        slug: recSlug,
        title: `E2E Recruitment ${TAG}`,
        year: 2026,
        advtNumber: `ADVT-${TAG}`,
        examinationId: exam.id,
        department: "E2E Dept",
        state: "All India",
        status: "ACTIVE",
        totalVacancies: 500,
        payLevel: "Level 7",
        basicPay: 44900,
        estimatedGross: 84000,
        estimatedInHand: 73000,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        notificationDate: new Date("2026-01-10"),
        applicationStart: new Date("2026-01-11"),
        applicationEnd: new Date("2026-02-10"),
        examDateText: "May 2026",
        summary: "End-to-end test recruitment cycle.",
      },
    });
    recId = rec.id;

    // 4. Initialize draft in Studio
    const baseTemplate = generateDrpeTemplate("complete_profile", {
      recruitmentId: rec.id,
      title: rec.title,
    });
    const draftV1 = await saveDrpeDraft({
      recruitmentId: rec.id,
      document: baseTemplate,
      changeSummary: "Initial E2E Studio draft",
      actor,
    });
    expect(draftV1.version.versionNumber).toBe(1);

    // 5-10. Add custom tab + section + dynamic table via ADD_TAB JSON import
    const customTabPayload = {
      id: "medical-standards",
      title: "Medical Standards",
      slug: "medical-standards",
      icon: "heart-pulse",
      order: 2,
      visible: true,
      enabled: true,
      sections: [
        {
          id: "med-table-sec",
          title: "Medical Categories",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "Visual Acuity",
              columns: [
                { key: "grade", label: "Grade", align: "left", format: "text" },
                { key: "criteria", label: "Criteria", align: "left", format: "text" },
              ],
              rows: [{ grade: "A-2", criteria: "6/9 without glasses" }],
              visible: true,
            },
          ],
        },
      ],
    };

    const dryRun = await importDrpeJson({
      recruitmentId: rec.id,
      mode: "ADD_TAB",
      payload: customTabPayload,
      dryRun: true,
      actor,
    });
    expect(dryRun.ok).toBe(true);
    expect(dryRun.diff?.addedTabs).toContain("medical-standards");

    const appliedV2 = await importDrpeJson({
      recruitmentId: rec.id,
      mode: "ADD_TAB",
      payload: customTabPayload,
      dryRun: false,
      actor,
    });
    expect(appliedV2.ok).toBe(true);
    expect(appliedV2.version?.versionNumber).toBe(2);

    // 11-15. Submit for verification -> Verify -> Publish -> Read public profile
    await transitionDrpeWorkflow({ recruitmentId: rec.id, action: "submit_review", actor });
    await transitionDrpeWorkflow({ recruitmentId: rec.id, action: "verify", actor });
    await transitionDrpeWorkflow({
      recruitmentId: rec.id,
      action: "publish",
      versionId: appliedV2.version?.id,
      actor,
    });

    const publicProfile = await getPublishedDrpeProfileBySlug(recSlug);
    expect(publicProfile?.document.layout.tabs.some((t) => t.id === "medical-standards")).toBe(true);

    // 16-17. Update only Overview tab via UPDATE_TAB; confirm medical-standards remains intact
    const updatedOverview = await importDrpeJson({
      recruitmentId: rec.id,
      mode: "UPDATE_TAB",
      targetTabId: "overview",
      payload: {
        id: "overview",
        title: "Overview (Updated)",
        slug: "overview",
        icon: "file-text",
        order: 1,
        visible: true,
        enabled: true,
        sections: [],
      },
      actor,
    });
    expect(updatedOverview.ok).toBe(true);
    const mergedTabs = (updatedOverview.config?.draftConfig as { layout: { tabs: Array<{ id: string }> } })
      .layout.tabs;
    expect(mergedTabs.some((t) => t.id === "medical-standards")).toBe(true);

    // 18. Restore v1
    await transitionDrpeWorkflow({
      recruitmentId: rec.id,
      action: "rollback",
      versionId: draftV1.version.id,
      actor,
    });
    const afterRollback = await getPublishedDrpeProfileBySlug(recSlug);
    expect(afterRollback?.document.layout.tabs.some((t) => t.id === "medical-standards")).toBe(false);

    // 19. Verify AuditLog history
    const logs = await prisma.auditLog.findMany({
      where: { actorId: actor.actorId },
      orderBy: { createdAt: "desc" },
    });
    const actions = logs.map((l) => l.action);
    expect(actions).toContain("ORGANISATION_CREATED");
    expect(actions).toContain("EXAMINATION_CREATED");
    expect(actions).toContain("DRPE_PUBLISHED");
    expect(actions).toContain("DRPE_VERSION_RESTORED");
  });
});
