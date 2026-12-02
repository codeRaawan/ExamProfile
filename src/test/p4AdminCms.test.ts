// @vitest-environment node
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  getAdminRecruitmentWorkspace,
  recordRecruitmentCorrigendum,
  updateRecruitmentOverview,
  upsertRecruitmentPostWithDetails,
  upsertRecruitmentSyllabus,
} from "@/lib/db/repositories/recruitmentEditor";
import { hasPermission } from "@/lib/auth/rbac";
import type { AuthenticatedUser } from "@/lib/auth/session";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_ORG_ID = `test-p4-org-${SUFFIX}`;
const OTHER_ORG_ID = `test-p4-other-org-${SUFFIX}`;
const TEST_EXAM_ID = `test-p4-exam-${SUFFIX}`;
const TEST_REC_ID = `test-p4-rec-${SUFFIX}`;
const TEST_REC_SLUG = `test-p4-slug-${SUFFIX}`;
const TEST_SOURCE_ID = `test-p4-src-${SUFFIX}`;
const TEST_ACTOR_ID = `test-p4-admin-${SUFFIX}`;

const prisma = getPrismaClient();
const ACTOR = { actorId: TEST_ACTOR_ID, actorRole: "SUPER_ADMIN" };

describe("P4 Admin CMS Consolidation & Complete Recruitment Studio", () => {
  beforeAll(async () => {
    await prisma.organization.create({
      data: {
        id: TEST_ORG_ID,
        slug: `test-p4-org-${SUFFIX}`,
        name: "Test P4 Commission",
        shortName: "TP4C",
        type: "Central Commission",
        website: "https://ssc.gov.in",
        description: "Isolated P4 Admin CMS test organization",
      },
    });

    await prisma.examination.create({
      data: {
        id: TEST_EXAM_ID,
        organizationId: TEST_ORG_ID,
        slug: `test-p4-exam-${SUFFIX}`,
        name: "Test P4 Examination",
        shortName: "TP4 Exam",
        category: "SSC",
        frequency: "Annual",
        description: "Isolated P4 Admin CMS test exam",
      },
    });

    await prisma.recruitment.create({
      data: {
        id: TEST_REC_ID,
        examinationId: TEST_EXAM_ID,
        slug: TEST_REC_SLUG,
        title: "Test P4 Recruitment 2026",
        year: 2026,
        advtNumber: "P4-01/2026",
        department: "Central Ministries",
        state: "All India",
        status: "ACTIVE",
        notificationDate: new Date("2026-01-15T00:00:00Z"),
        applicationStart: new Date("2026-01-16T00:00:00Z"),
        applicationEnd: new Date("2026-02-15T00:00:00Z"),
        examDateText: "May 2026",
        totalVacancies: 500,
        payLevel: "Level-7",
        basicPay: 44900,
        estimatedGross: 78000,
        estimatedInHand: 69000,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        summary: "Initial P4 test summary",
        verificationStatus: "UNVERIFIED",
      },
    });

    await prisma.officialSource.create({
      data: {
        id: TEST_SOURCE_ID,
        organizationId: TEST_ORG_ID,
        examinationId: TEST_EXAM_ID,
        recruitmentId: TEST_REC_ID,
        title: "Official P4 Corrigendum Notice",
        sourceType: "Corrigendum",
        url: "https://ssc.gov.in/test-p4-corrigendum.pdf",
        classification: "OFFICIAL_CORRIGENDUM",
        publicationDate: new Date("2026-02-01T00:00:00Z"),
        lastCheckedAt: new Date("2026-02-02T00:00:00Z"),
        lastVerifiedDate: new Date("2026-02-02T00:00:00Z"),
        status: "VERIFIED",
      },
    });
  });

  afterAll(async () => {
    await prisma.auditLog.deleteMany({ where: { actorId: TEST_ACTOR_ID } });
    const provenances = await prisma.fieldProvenance.findMany({
      where: { recruitmentId: TEST_REC_ID },
      select: { id: true },
    });
    if (provenances.length > 0) {
      await prisma.fieldProvenanceHistory.deleteMany({
        where: { provenanceId: { in: provenances.map((p) => p.id) } },
      });
      await prisma.fieldProvenance.deleteMany({
        where: { recruitmentId: TEST_REC_ID },
      });
    }
    await prisma.syllabus.deleteMany({ where: { recruitmentId: TEST_REC_ID } });
    await prisma.recruitmentPost.deleteMany({ where: { recruitmentId: TEST_REC_ID } });
    await prisma.officialSource.deleteMany({ where: { id: TEST_SOURCE_ID } });
    await prisma.recruitment.deleteMany({ where: { id: TEST_REC_ID } });
    await prisma.examination.deleteMany({ where: { id: TEST_EXAM_ID } });
    await prisma.organization.deleteMany({ where: { id: TEST_ORG_ID } });
  });

  it("updates recruitment overview and records AuditLog", async () => {
    const updated = await updateRecruitmentOverview(
      TEST_REC_ID,
      {
        title: "Test P4 Recruitment 2026 (Revised)",
        totalVacancies: 650,
        verificationStatus: "VERIFIED",
      },
      ACTOR
    );

    expect(updated.title).toBe("Test P4 Recruitment 2026 (Revised)");
    expect(updated.totalVacancies).toBe(650);
    expect(updated.verificationStatus).toBe("VERIFIED");

    const log = await prisma.auditLog.findFirst({
      where: {
        actorId: TEST_ACTOR_ID,
        action: "RECRUITMENT_OVERVIEW_UPDATED",
        entityId: TEST_REC_ID,
      },
    });
    expect(log).not.toBeNull();
  });

  it("creates and updates an independent post with salary, vacancy, and eligibility", async () => {
    const created = await upsertRecruitmentPostWithDetails(
      {
        recruitmentId: TEST_REC_ID,
        slug: "assistant-section-officer",
        postName: "Assistant Section Officer",
        department: "CSS",
        ministry: "DoPT",
        postingLocations: "New Delhi",
        responsibilities: "Policy drafting and file management",
        promotionHierarchy: ["ASO", "Section Officer", "Under Secretary"],
        salary: {
          payLevel: "Level-7",
          basicPay: 44900,
          allowances: "DA, HRA, TA",
          deductions: "NPS, CGHS",
          grossSalaryEstimate: 81000,
          inHandSalaryEstimate: 71000,
          isEstimate: true,
          source: "7th CPC",
          verificationStatus: "VERIFIED",
        },
        vacancy: {
          ur: 200,
          obc: 120,
          ews: 45,
          sc: 65,
          st: 35,
          pwbd: 15,
          total: 465,
          source: "Notice P4-01/2026",
          verificationStatus: "VERIFIED",
        },
        eligibility: {
          version: "2026.1",
          minAge: 20,
          maxAge: 30,
          ageReferenceDate: new Date("2026-08-01T00:00:00Z"),
          qualification: "Bachelor's Degree from a recognized University",
          requiredEducation: "GRADUATE",
          physicalStandards: null,
          postSpecificNotes: ["Computer proficiency required"],
          source: "Notice P4-01/2026",
          verificationStatus: "VERIFIED",
        },
      },
      ACTOR
    );

    expect(created).not.toBeNull();
    expect(created?.salary?.basicPay).toBe(44900);
    expect(created?.vacancy?.total).toBe(465);
    expect(created?.eligibility?.requiredEducation).toBe("GRADUATE");

    const updated = await upsertRecruitmentPostWithDetails(
      {
        id: created!.id,
        recruitmentId: TEST_REC_ID,
        slug: "assistant-section-officer",
        postName: "Assistant Section Officer",
        department: "CSS",
        ministry: "DoPT",
        postingLocations: "New Delhi",
        responsibilities: "Updated responsibilities",
        promotionHierarchy: ["ASO", "Section Officer", "Under Secretary"],
        salary: {
          payLevel: "Level-7",
          basicPay: 46200,
          allowances: "DA, HRA, TA",
          deductions: "NPS, CGHS",
          grossSalaryEstimate: 83000,
          inHandSalaryEstimate: 73000,
          isEstimate: true,
          source: "7th CPC Revised",
          verificationStatus: "VERIFIED",
        },
        vacancy: {
          ur: 210,
          obc: 125,
          ews: 45,
          sc: 65,
          st: 35,
          pwbd: 15,
          total: 480,
          source: "Corrigendum P4-02/2026",
          verificationStatus: "VERIFIED",
        },
        eligibility: {
          version: "2026.2",
          minAge: 20,
          maxAge: 30,
          ageReferenceDate: new Date("2026-08-01T00:00:00Z"),
          qualification: "Bachelor's Degree from a recognized University",
          requiredEducation: "GRADUATE",
          physicalStandards: null,
          postSpecificNotes: ["CPT mandatory"],
          source: "Corrigendum P4-02/2026",
          verificationStatus: "VERIFIED",
        },
      },
      ACTOR
    );

    expect(updated?.salary?.basicPay).toBe(46200);
    expect(updated?.vacancy?.total).toBe(480);

    const updateLog = await prisma.auditLog.findFirst({
      where: {
        actorId: TEST_ACTOR_ID,
        action: "RECRUITMENT_POST_UPDATED",
        entityId: created!.id,
      },
    });
    expect(updateLog).not.toBeNull();
  });

  it("creates and updates a recruitment-linked syllabus", async () => {
    const created = await upsertRecruitmentSyllabus(
      {
        examinationId: TEST_EXAM_ID,
        recruitmentId: TEST_REC_ID,
        version: "2026.1",
        title: "Test P4 Tier I & II Syllabus",
        effectiveYear: 2026,
        verificationStatus: "VERIFIED",
        subjects: [
          {
            name: "Quantitative Aptitude",
            order: 1,
            topics: [
              {
                unit: "Unit 1",
                topic: "Arithmetic",
                subtopics: ["Percentages", "Ratio and Proportion"],
              },
            ],
          },
        ],
      },
      ACTOR
    );

    expect(created.subjects).toHaveLength(1);
    expect(created.subjects[0].topics).toHaveLength(1);

    const updated = await upsertRecruitmentSyllabus(
      {
        id: created.id,
        examinationId: TEST_EXAM_ID,
        recruitmentId: TEST_REC_ID,
        version: "2026.2",
        title: "Test P4 Tier I & II Syllabus (Updated)",
        effectiveYear: 2026,
        verificationStatus: "VERIFIED",
        subjects: [
          {
            name: "Quantitative Aptitude",
            order: 1,
            topics: [
              {
                unit: "Unit 1",
                topic: "Arithmetic",
                subtopics: ["Percentages", "Profit & Loss"],
              },
            ],
          },
          {
            name: "English Comprehension",
            order: 2,
            topics: [
              {
                unit: "Unit 1",
                topic: "Grammar",
                subtopics: ["Spot the Error", "Active/Passive"],
              },
            ],
          },
        ],
      },
      ACTOR
    );

    expect(updated.version).toBe("2026.2");
    expect(updated.subjects).toHaveLength(2);
  });

  it("records corrigendum history and returns full workspace", async () => {
    await recordRecruitmentCorrigendum(
      {
        recruitmentId: TEST_REC_ID,
        fieldIdentifier: "totalVacancies",
        informationCategory: "Vacancy",
        newValue: "650",
        sourceId: TEST_SOURCE_ID,
        corrigendumRef: "CORR-P4-01",
        reasonForChange: "Initial tentative vacancy notice",
      },
      ACTOR
    );

    const second = await recordRecruitmentCorrigendum(
      {
        recruitmentId: TEST_REC_ID,
        fieldIdentifier: "totalVacancies",
        informationCategory: "Vacancy",
        newValue: "700",
        sourceId: TEST_SOURCE_ID,
        corrigendumRef: "CORR-P4-02",
        reasonForChange: "Revised upward by 50 posts",
      },
      ACTOR
    );

    expect(second.currentValue).toBe("700");

    const workspace = await getAdminRecruitmentWorkspace(TEST_REC_ID);
    expect(workspace).not.toBeNull();
    expect(workspace?.recruitment.posts).toHaveLength(1);
    expect(workspace?.recruitment.syllabi).toHaveLength(1);
    expect(workspace?.recruitment.sources).toHaveLength(1);
    expect(workspace?.provenance.length).toBeGreaterThanOrEqual(1);
    const vacancyProv = workspace?.provenance.find(
      (p) => p.fieldIdentifier === "totalVacancies"
    );
    expect(vacancyProv?.history.length).toBeGreaterThanOrEqual(1);
  });

  it("enforces RBAC permission scoping for RECRUITMENT_MANAGE", () => {
    const superAdmin: AuthenticatedUser = {
      id: "u-super",
      name: "Super",
      email: "super@examprofile.in",
      role: "SUPER_ADMIN",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionId: "s-1",
      permissions: [],
    };
    const orgAdmin: AuthenticatedUser = {
      id: "u-org",
      name: "Org Admin",
      email: "org@examprofile.in",
      role: "ADMIN",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionId: "s-2",
      permissions: [
        {
          permission: "RECRUITMENT_MANAGE",
          organizationId: TEST_ORG_ID,
          examinationId: null,
        },
      ],
    };
    const candidate: AuthenticatedUser = {
      id: "u-cand",
      name: "Candidate",
      email: "cand@examprofile.in",
      role: "CANDIDATE",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionId: "s-3",
      permissions: [],
    };

    expect(
      hasPermission(superAdmin, "RECRUITMENT_MANAGE", { organizationId: OTHER_ORG_ID })
    ).toBe(true);
    expect(
      hasPermission(orgAdmin, "RECRUITMENT_MANAGE", { organizationId: TEST_ORG_ID })
    ).toBe(true);
    expect(
      hasPermission(orgAdmin, "RECRUITMENT_MANAGE", { organizationId: OTHER_ORG_ID })
    ).toBe(false);
    expect(
      hasPermission(candidate, "RECRUITMENT_MANAGE", { organizationId: TEST_ORG_ID })
    ).toBe(false);
  });
});
