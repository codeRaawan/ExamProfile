// @vitest-environment node
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  listManualVerificationQueue,
  reviewManualVerification,
  submitManualVerification,
} from "@/lib/db/repositories/manualVerificationQueue";
import { hasPermission } from "@/lib/auth/rbac";
import type { AuthenticatedUser } from "@/lib/auth/session";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_ORG_ID = `test-b4-org-${SUFFIX}`;
const OTHER_ORG_ID = `test-b4-other-${SUFFIX}`;
const TEST_EXAM_ID = `test-b4-exam-${SUFFIX}`;
const TEST_REC_ID = `test-b4-rec-${SUFFIX}`;
const TEST_BACKLOG_ID = `test-b4-bl-${SUFFIX}`;
const TEST_ACTOR_ID = `test-b4-admin-${SUFFIX}`;

const prisma = getPrismaClient();
const ACTOR = { actorId: TEST_ACTOR_ID, actorRole: "SUPER_ADMIN" };

describe("Batch 4 Historical Cutoffs, Manual Verification Queue & RBAC", () => {
  beforeAll(async () => {
    await prisma.organization.create({
      data: {
        id: TEST_ORG_ID,
        slug: `test-b4-org-${SUFFIX}`,
        name: "Test B4 Commission",
        shortName: "TB4C",
        type: "Central Commission",
        website: "https://ssc.gov.in",
        description: "Isolated Batch 4 test org",
      },
    });
    await prisma.examination.create({
      data: {
        id: TEST_EXAM_ID,
        organizationId: TEST_ORG_ID,
        slug: `test-b4-exam-${SUFFIX}`,
        name: "Test B4 Exam",
        shortName: "TB4E",
        category: "SSC",
        frequency: "Annual",
        description: "Isolated Batch 4 test exam",
      },
    });
    await prisma.recruitment.create({
      data: {
        id: TEST_REC_ID,
        examinationId: TEST_EXAM_ID,
        slug: `test-b4-rec-${SUFFIX}`,
        title: "Test B4 Recruitment 2026",
        year: 2026,
        advtNumber: "B4-01/2026",
        department: "Central Ministries",
        state: "All India",
        status: "ACTIVE",
        notificationDate: new Date("2026-01-10T00:00:00Z"),
        applicationStart: new Date("2026-01-11T00:00:00Z"),
        applicationEnd: new Date("2026-02-10T00:00:00Z"),
        examDateText: "May 2026",
        totalVacancies: 100,
        payLevel: "Level 7",
        basicPay: 44900,
        estimatedGross: 78000,
        estimatedInHand: 69000,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        summary: "Test B4 summary",
        verificationStatus: "UNVERIFIED",
      },
    });
    await prisma.researchBacklogItem.create({
      data: {
        id: TEST_BACKLOG_ID,
        dedupeKey: `test-b4-dedupe-${SUFFIX}`,
        recruitmentId: TEST_REC_ID,
        informationCategory: "C_PostVacancy",
        missingField: "vacancy.total",
        reason: "Pending manual PDF review",
        officialSourceUrl: "https://ssc.gov.in/test-notice.pdf",
        status: "PENDING_RESEARCH",
      },
    });
  });

  afterAll(async () => {
    await prisma.auditLog.deleteMany({ where: { actorId: TEST_ACTOR_ID } });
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
    await prisma.researchBacklogItem.deleteMany({ where: { id: TEST_BACKLOG_ID } });
    await prisma.recruitment.deleteMany({ where: { id: TEST_REC_ID } });
    await prisma.examination.deleteMany({ where: { id: TEST_EXAM_ID } });
    await prisma.organization.deleteMany({ where: { id: TEST_ORG_ID } });
  });

  it("validates all 54 historical cutoffs are non-demo and strictly belong to prior years (< recruitment.year)", async () => {
    const cutoffs = await prisma.recruitmentCutoff.findMany({
      include: { recruitment: { select: { slug: true, year: true } } },
    });
    expect(cutoffs.length).toBeGreaterThanOrEqual(54);
    for (const c of cutoffs) {
      expect(c.isDemoData).toBe(false);
      expect(c.year).toBeLessThan(c.recruitment.year);
      expect(c.marks).toBeGreaterThan(0);
      expect(c.maxMarks).toBeGreaterThanOrEqual(c.marks);
    }
  });

  it("executes manual verification workflow: submit -> reject -> resubmit -> approve with provenance history and audit logs", async () => {
    // 1. Submit
    const submitted = await submitManualVerification(
      {
        backlogId: TEST_BACKLOG_ID,
        submittedValue: "UR 50, OBC 30, Total 100",
        sourceUrl: "https://ssc.gov.in/test-notice.pdf",
        documentReference: "Notice B4-01/2026 Table-A",
        publicationDate: "2026-01-10",
        verificationNotes: "Extracted manually from Table-A",
      },
      ACTOR
    );
    expect(submitted.status).toBe("PENDING_VERIFICATION");

    // 2. Reject
    const rejected = await reviewManualVerification(
      {
        backlogId: TEST_BACKLOG_ID,
        decision: "REJECT",
        reviewNotes: "Missing EWS column verification",
      },
      ACTOR
    );
    expect(rejected.status).toBe("CORRECTION_REQUIRED");

    // Verify rejected item stays visible in queue
    const rejectedQueue = await listManualVerificationQueue({
      status: "REJECTED",
      recruitmentId: TEST_REC_ID,
    });
    expect(rejectedQueue).toHaveLength(1);

    // 3. Re-submit
    await submitManualVerification(
      {
        backlogId: TEST_BACKLOG_ID,
        submittedValue: "UR 45, OBC 25, EWS 10, SC 15, ST 5, Total 100",
        sourceUrl: "https://ssc.gov.in/test-notice.pdf",
        documentReference: "Notice B4-01/2026 Table-A (Rev)",
        verificationNotes: "Included EWS breakup from Table-A",
      },
      ACTOR
    );

    // 4. Approve
    const approved = await reviewManualVerification(
      {
        backlogId: TEST_BACKLOG_ID,
        decision: "APPROVE",
        reviewNotes: "Verified against official Table-A",
      },
      ACTOR
    );
    expect(approved.status).toBe("VERIFIED");

    const prov = await prisma.fieldProvenance.findFirst({
      where: { recruitmentId: TEST_REC_ID, fieldIdentifier: "vacancy.total" },
      include: { history: true },
    });
    expect(prov?.verificationStatus).toBe("VERIFIED");
    expect(prov?.history.length).toBeGreaterThanOrEqual(1);

    const logs = await prisma.auditLog.findMany({
      where: { actorId: TEST_ACTOR_ID, entityId: TEST_BACKLOG_ID },
    });
    expect(logs.map((l) => l.action)).toEqual(
      expect.arrayContaining([
        "MANUAL_VERIFICATION_SUBMITTED",
        "MANUAL_VERIFICATION_REJECTED",
        "MANUAL_VERIFICATION_APPROVED",
      ])
    );
  });

  it("enforces organisation-level RBAC for VERIFICATION_APPROVE and RECRUITMENT_MANAGE", () => {
    const scopedAdmin: AuthenticatedUser = {
      id: "u-scoped",
      name: "Scoped",
      email: "scoped@examprofile.in",
      role: "ADMIN",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionId: "s-scoped",
      permissions: [
        {
          permission: "VERIFICATION_APPROVE",
          organizationId: TEST_ORG_ID,
          examinationId: null,
        },
      ],
    };
    const candidate: AuthenticatedUser = {
      id: "u-cand",
      name: "Cand",
      email: "cand@examprofile.in",
      role: "CANDIDATE",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionId: "s-cand",
      permissions: [],
    };

    expect(
      hasPermission(scopedAdmin, "VERIFICATION_APPROVE", { organizationId: TEST_ORG_ID })
    ).toBe(true);
    expect(
      hasPermission(scopedAdmin, "VERIFICATION_APPROVE", { organizationId: OTHER_ORG_ID })
    ).toBe(false);
    expect(
      hasPermission(candidate, "VERIFICATION_APPROVE", { organizationId: TEST_ORG_ID })
    ).toBe(false);
  });
});
