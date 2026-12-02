// @vitest-environment node
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  computeFreshnessStatus,
  recordFieldProvenance,
  registerOfficialSource,
  transitionFieldProvenanceStatus,
  verifyOfficialSource,
} from "@/lib/db/repositories";
import { canManageOrganisation } from "@/lib/auth/rbac";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_ORG_ID = `test-p3-org-${SUFFIX}`;
const TEST_OTHER_ORG_ID = `test-p3-other-org-${SUFFIX}`;
const TEST_EXAM_ID = `test-p3-exam-${SUFFIX}`;
const TEST_REC_ID = `test-p3-rec-${SUFFIX}`;
const TEST_POST_ID = `test-p3-post-${SUFFIX}`;

const prisma = getPrismaClient();
const actor = { actorId: "p3-test-admin", actorRole: "SUPER_ADMIN" };

describe("P3 Source Verification, Field Provenance & Freshness Infrastructure", () => {
  beforeAll(async () => {
    await prisma.organization.create({
      data: {
        id: TEST_ORG_ID,
        slug: `test-p3-org-${SUFFIX}`,
        name: "Test P3 Org",
        shortName: "TP3",
        type: "Central Commission",
        website: "https://ssc.gov.in",
        description: "Isolated P3 test org",
      },
    });
    await prisma.examination.create({
      data: {
        id: TEST_EXAM_ID,
        organizationId: TEST_ORG_ID,
        slug: `test-p3-exam-${SUFFIX}`,
        name: "Test P3 Exam",
        shortName: "TP3E",
        category: "SSC",
        frequency: "Annual",
        description: "Isolated P3 test exam",
      },
    });
    await prisma.recruitment.create({
      data: {
        id: TEST_REC_ID,
        examinationId: TEST_EXAM_ID,
        slug: `test-p3-rec-${SUFFIX}`,
        title: "Test P3 Recruitment",
        year: 2026,
        advtNumber: "TP3-01/2026",
        department: "Test Dept",
        state: "All India",
        status: "ACTIVE",
        totalVacancies: 500,
        payLevel: "Level-7",
        basicPay: 44900,
        estimatedGross: 78000,
        estimatedInHand: 68000,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        notificationDate: new Date("2026-01-01"),
        applicationStart: new Date("2026-01-01"),
        applicationEnd: new Date("2026-01-31"),
        examDateText: "TBA",
        summary: "Isolated P3 test recruitment",
      },
    });
    await prisma.recruitmentPost.create({
      data: {
        id: TEST_POST_ID,
        slug: `test-p3-post-${SUFFIX}`,
        recruitmentId: TEST_REC_ID,
        postName: "Test P3 Officer",
        department: "Test Dept",
        ministry: "Test Ministry",
        postingLocations: "All India",
        responsibilities: "Testing provenance",
        promotionHierarchy: ["Level 7", "Level 8"],
      },
    });
  });

  afterAll(async () => {
    await prisma.fieldProvenance.deleteMany({ where: { recruitmentId: TEST_REC_ID } });
    await prisma.officialSource.deleteMany({ where: { recruitmentId: TEST_REC_ID } });
    await prisma.recruitmentPost.deleteMany({ where: { id: TEST_POST_ID } });
    await prisma.recruitment.deleteMany({ where: { id: TEST_REC_ID } });
    await prisma.examination.deleteMany({ where: { id: TEST_EXAM_ID } });
    await prisma.organization.deleteMany({ where: { id: TEST_ORG_ID } });
    await prisma.auditLog.deleteMany({ where: { actorId: "p3-test-admin" } });
    await prisma.verificationRecord.deleteMany({ where: { verifiedBy: "p3-test-admin" } });
    await prisma.$disconnect();
  });

  it("registers, verifies, tracks corrigendum history, and detects multi-source conflicts", async () => {
    const src1 = await registerOfficialSource(
      {
        recruitmentId: TEST_REC_ID,
        title: "Original Notification 01/2026",
        sourceType: "NOTIFICATION_PDF",
        classification: "OFFICIAL_NOTIFICATION",
        url: "https://ssc.gov.in",
        publicationDate: new Date("2026-01-01"),
        status: "UNVERIFIED",
      },
      actor
    );
    expect(src1.organizationId).toBe(TEST_ORG_ID);
    expect(src1.freshnessStatus).toBe("NOT_CHECKED");

    const verifiedSrc1 = await verifyOfficialSource(
      { sourceId: src1.id, status: "VERIFIED", notes: "Verified against ssc.gov.in" },
      actor
    );
    expect(verifiedSrc1.status).toBe("VERIFIED");
    expect(verifiedSrc1.freshnessStatus).toBe("CURRENT");

    // Post-level provenance + corrigendum history
    const p1 = await recordFieldProvenance(
      {
        entityType: "POST",
        entityId: TEST_POST_ID,
        recruitmentId: TEST_REC_ID,
        postId: TEST_POST_ID,
        fieldIdentifier: "vacancy.total",
        informationCategory: "VACANCY",
        currentValue: "500",
        sourceId: src1.id,
        clauseReference: "Para 3.1",
        verificationStatus: "VERIFIED",
      },
      actor
    );
    expect(p1.verificationStatus).toBe("VERIFIED");

    // Corrigendum updates same source -> preserves supersededValue & FieldProvenanceHistory
    const p1Updated = await recordFieldProvenance(
      {
        entityType: "POST",
        entityId: TEST_POST_ID,
        recruitmentId: TEST_REC_ID,
        postId: TEST_POST_ID,
        fieldIdentifier: "vacancy.total",
        informationCategory: "VACANCY",
        currentValue: "650",
        sourceId: src1.id,
        corrigendumRef: "Corrigendum-1",
        reasonForChange: "Revised vacancies notified",
        verificationStatus: "VERIFIED",
      },
      actor
    );
    expect(p1Updated.supersededValue).toBe("500");

    const history = await prisma.fieldProvenanceHistory.findMany({
      where: { provenanceId: p1.id },
      orderBy: { changedAt: "asc" },
    });
    expect(history.length).toBe(2);
    expect(history[1].previousValue).toBe("500");
    expect(history[1].newValue).toBe("650");
    expect(history[1].corrigendumRef).toBe("Corrigendum-1");

    // Second source with conflicting value triggers CONFLICTING status
    const src2 = await registerOfficialSource(
      {
        recruitmentId: TEST_REC_ID,
        title: "Regional Notice Conflicting",
        sourceType: "OFFICIAL_PORTAL",
        classification: "OFFICIAL_CORRIGENDUM",
        url: "https://ssc.gov.in/regional",
        publicationDate: new Date("2026-01-15"),
        status: "VERIFIED",
      },
      actor
    );

    const conflictProv = await recordFieldProvenance(
      {
        entityType: "POST",
        entityId: TEST_POST_ID,
        recruitmentId: TEST_REC_ID,
        postId: TEST_POST_ID,
        fieldIdentifier: "vacancy.total",
        informationCategory: "VACANCY",
        currentValue: "600",
        sourceId: src2.id,
      },
      actor
    );
    expect(conflictProv.isConflict).toBe(true);
    expect(conflictProv.verificationStatus).toBe("CONFLICTING");

    const resolved = await transitionFieldProvenanceStatus(
      { provenanceId: conflictProv.id, verificationStatus: "OUTDATED", resolveConflict: true },
      actor
    );
    expect(resolved.verificationStatus).toBe("OUTDATED");
    expect(resolved.isConflict).toBe(false);
  });

  it("computes category-specific freshness and enforces org-scoped RBAC", () => {
    const now = new Date("2026-12-03T00:00:00Z");
    const tenDaysAgo = new Date("2026-11-23T00:00:00Z");
    const twentyDaysAgo = new Date("2026-11-13T00:00:00Z");

    expect(computeFreshnessStatus({ lastVerifiedAt: null })).toBe("NOT_CHECKED");
    expect(
      computeFreshnessStatus({ lastVerifiedAt: tenDaysAgo, category: "EXAM_DATE", now })
    ).toBe("REVIEW_DUE");
    expect(
      computeFreshnessStatus({ lastVerifiedAt: twentyDaysAgo, category: "EXAM_DATE", now })
    ).toBe("STALE");
    expect(
      computeFreshnessStatus({ lastVerifiedAt: twentyDaysAgo, category: "SALARY", now })
    ).toBe("CURRENT");

    const scopedAdmin = {
      id: "u1",
      email: "scoped@examprofile.in",
      name: "Scoped Admin",
      role: "ADMIN" as const,
      accountStatus: "ACTIVE" as const,
      emailVerifiedAt: new Date(),
      sessionId: "sess-1",
      permissions: [
        {
          permission: "ORGANISATION_MANAGE" as const,
          organizationId: TEST_ORG_ID,
          examinationId: null,
        },
      ],
    };
    expect(canManageOrganisation(scopedAdmin, TEST_ORG_ID)).toBe(true);
    expect(canManageOrganisation(scopedAdmin, TEST_OTHER_ORG_ID)).toBe(false);
  });
});
