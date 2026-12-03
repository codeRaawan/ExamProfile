// @vitest-environment node
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}));
import { getPrismaClient } from "@/lib/db/prisma";
import {
  reviewManualVerification,
  submitManualVerification,
} from "@/lib/db/repositories/manualVerificationQueue";
import { GET as queueGet, POST as queuePost } from "@/app/api/admin/manual-queue/route";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_ORG_ID = `test-b5-org-${SUFFIX}`;
const TEST_EXAM_ID = `test-b5-exam-${SUFFIX}`;
const TEST_REC_ID = `test-b5-rec-${SUFFIX}`;
const TEST_BACKLOG_ID = `test-b5-bl-${SUFFIX}`;
const TEST_ACTOR_ID = `test-b5-admin-${SUFFIX}`;

const prisma = getPrismaClient();
const ACTOR = { actorId: TEST_ACTOR_ID, actorRole: "SUPER_ADMIN" };

describe("Batch 5 Manual Verification Workflow Security & Concurrency", () => {
  beforeAll(async () => {
    await prisma.organization.create({
      data: {
        id: TEST_ORG_ID,
        slug: `test-b5-org-${SUFFIX}`,
        name: "Test B5 Org",
        shortName: "TB5",
        type: "Central Commission",
        website: "https://ssc.gov.in",
        description: "Batch 5 test org",
      },
    });
    await prisma.examination.create({
      data: {
        id: TEST_EXAM_ID,
        organizationId: TEST_ORG_ID,
        slug: `test-b5-exam-${SUFFIX}`,
        name: "Test B5 Exam",
        shortName: "TB5E",
        category: "SSC",
        frequency: "Annual",
        description: "Batch 5 test exam",
      },
    });
    await prisma.recruitment.create({
      data: {
        id: TEST_REC_ID,
        examinationId: TEST_EXAM_ID,
        slug: `test-b5-rec-${SUFFIX}`,
        title: "Test B5 Recruitment 2026",
        year: 2026,
        advtNumber: "B5-01/2026",
        department: "Central",
        state: "All India",
        status: "ACTIVE",
        notificationDate: new Date("2026-01-01T00:00:00Z"),
        applicationStart: new Date("2026-01-02T00:00:00Z"),
        applicationEnd: new Date("2026-02-01T00:00:00Z"),
        examDateText: "May 2026",
        totalVacancies: 50,
        payLevel: "Level 7",
        basicPay: 44900,
        estimatedGross: 78000,
        estimatedInHand: 69000,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        summary: "Test B5 summary",
        verificationStatus: "UNVERIFIED",
      },
    });
    await prisma.researchBacklogItem.create({
      data: {
        id: TEST_BACKLOG_ID,
        dedupeKey: `test-b5-dedupe-${SUFFIX}`,
        recruitmentId: TEST_REC_ID,
        informationCategory: "C_PostVacancy",
        missingField: "vacancy.total",
        reason: "Pending manual PDF verification",
        officialSourceUrl: "https://ssc.gov.in/b5-test.pdf",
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

  it("rejects unauthenticated GET and POST requests to /api/admin/manual-queue with HTTP 401", async () => {
    const getRes = await queueGet(new NextRequest("http://localhost:3000/api/admin/manual-queue"));
    expect(getRes.status).toBe(401);

    const postRes = await queuePost(
      new NextRequest("http://localhost:3000/api/admin/manual-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          backlogId: TEST_BACKLOG_ID,
          submittedValue: "50",
          sourceUrl: "https://ssc.gov.in/b5.pdf",
          documentReference: "Notice B5",
          verificationNotes: "Test",
        }),
      })
    );
    expect(postRes.status).toBe(401);
  });

  it("prevents duplicate submission and duplicate/concurrent approval", async () => {
    await submitManualVerification(
      {
        backlogId: TEST_BACKLOG_ID,
        submittedValue: "UR 25, OBC 15, SC 10, Total 50",
        sourceUrl: "https://ssc.gov.in/b5-test.pdf",
        documentReference: "Notice B5-01/2026",
        verificationNotes: "Verified from Table 1",
      },
      ACTOR
    );

    // Duplicate submission while SUBMITTED_FOR_REVIEW must fail
    await expect(
      submitManualVerification(
        {
          backlogId: TEST_BACKLOG_ID,
          submittedValue: "UR 30, Total 50",
          sourceUrl: "https://ssc.gov.in/b5-test.pdf",
          documentReference: "Notice B5-01/2026",
          verificationNotes: "Duplicate attempt",
        },
        ACTOR
      )
    ).rejects.toThrow(/Duplicate submission rejected/i);

    // First approval succeeds
    const approved = await reviewManualVerification(
      {
        backlogId: TEST_BACKLOG_ID,
        decision: "APPROVE",
        reviewNotes: "Approved in Batch 5 test",
      },
      ACTOR
    );
    expect(approved.status).toBe("VERIFIED");

    // Duplicate approval fails
    await expect(
      reviewManualVerification(
        {
          backlogId: TEST_BACKLOG_ID,
          decision: "APPROVE",
          reviewNotes: "Second approval attempt",
        },
        ACTOR
      )
    ).rejects.toThrow(/SUBMITTED_FOR_REVIEW/i);
  });
});
