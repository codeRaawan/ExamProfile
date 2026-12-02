// @vitest-environment node
import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { getPrismaClient, verifyDatabaseConnection, withDatabaseTransaction } from "@/lib/db/prisma";
import {
  createImportJob,
  createNotification,
  findRecruitmentBySlug,
  listVerificationHistory,
  recordImportFile,
  recordVerificationAction,
  upsertExamination,
  upsertOrganization,
} from "@/lib/db/repositories";
import { DatabaseError } from "@/lib/db/errors";

const TEST_PREFIX = `stage2-test-${Date.now()}`;
const prisma = getPrismaClient();

describe("Stage 2 PostgreSQL & Prisma Database Foundation", () => {
  afterAll(async () => {
    // Clean up any synthetic test records created during this suite in reverse dependency order
    await prisma.verificationRecord.deleteMany({
      where: { entityId: { startsWith: TEST_PREFIX } },
    });
    await prisma.importJob.deleteMany({
      where: { initiatedBy: { startsWith: TEST_PREFIX } },
    });
    await prisma.userApplication.deleteMany({
      where: { userId: `${TEST_PREFIX}-user` },
    });
    await prisma.userProfile.deleteMany({
      where: { id: `${TEST_PREFIX}-user` },
    });
    await prisma.recruitmentPost.deleteMany({
      where: { slug: { startsWith: TEST_PREFIX } },
    });
    await prisma.recruitmentNotification.deleteMany({
      where: { notificationNumber: { startsWith: TEST_PREFIX } },
    });
    await prisma.recruitment.deleteMany({
      where: { slug: { startsWith: TEST_PREFIX } },
    });
    await prisma.examination.deleteMany({
      where: { slug: { startsWith: TEST_PREFIX } },
    });
    await prisma.organization.deleteMany({
      where: { slug: { startsWith: TEST_PREFIX } },
    });
    await prisma.$disconnect();
  });

  it("1. verifies live PostgreSQL connection to examprofile_dev", async () => {
    const info = await verifyDatabaseConnection();
    expect(info.ok).toBe(true);
    expect(info.database).toBe("examprofile_dev");
    expect(info.user).toBe("examprofile_app");
    expect(info.version).toContain("PostgreSQL");
  });

  it("2-7. supports Organisation -> Examination -> multiple Recruitments -> Posts & Notifications", async () => {
    const org = await upsertOrganization({
      slug: `${TEST_PREFIX}-org`,
      name: "Stage 2 Test Commission",
      shortName: "S2TC",
      type: "Central Commission",
      website: "https://example.gov.in",
      description: "Synthetic test organisation",
    });
    expect(org.slug).toBe(`${TEST_PREFIX}-org`);

    const exam = await upsertExamination({
      slug: `${TEST_PREFIX}-exam`,
      name: "Stage 2 Test Examination",
      shortName: "S2TE",
      category: "SSC",
      organizationId: org.id,
      description: "Synthetic test examination",
      frequency: "Annual",
    });
    expect(exam.organizationId).toBe(org.id);

    const rec2025 = await prisma.recruitment.create({
      data: {
        slug: `${TEST_PREFIX}-rec-2025`,
        title: "Test Cycle 2025",
        year: 2025,
        advtNumber: `${TEST_PREFIX}-2025`,
        examinationId: exam.id,
        department: "Test Dept",
        state: "All India",
        status: "CLOSED",
        totalVacancies: 100,
        payLevel: "Level 7",
        basicPay: 44900,
        estimatedGross: 80000,
        estimatedInHand: 70000,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        notificationDate: new Date("2025-01-15"),
        applicationStart: new Date("2025-01-16"),
        applicationEnd: new Date("2025-02-15"),
        examDateText: "May 2025",
        summary: "Cycle 2025",
      },
    });

    const rec2026 = await prisma.recruitment.create({
      data: {
        slug: `${TEST_PREFIX}-rec-2026`,
        title: "Test Cycle 2026",
        year: 2026,
        advtNumber: `${TEST_PREFIX}-2026`,
        examinationId: exam.id,
        department: "Test Dept",
        state: "All India",
        status: "ACTIVE",
        totalVacancies: 250,
        payLevel: "Level 7",
        basicPay: 44900,
        estimatedGross: 84500,
        estimatedInHand: 73800,
        applicationFeeGen: 100,
        applicationFeeRes: 0,
        notificationDate: new Date("2026-01-15"),
        applicationStart: new Date("2026-01-16"),
        applicationEnd: new Date("2026-02-15"),
        examDateText: "May 2026",
        summary: "Cycle 2026",
      },
    });

    expect(rec2025.examinationId).toBe(exam.id);
    expect(rec2026.examinationId).toBe(exam.id);

    // Multiple posts under one recruitment cycle
    const post1 = await prisma.recruitmentPost.create({
      data: {
        slug: `${TEST_PREFIX}-post-1`,
        recruitmentId: rec2026.id,
        postName: "Test Officer A",
        department: "Dept A",
        ministry: "Ministry A",
        postingLocations: "New Delhi",
        responsibilities: "Testing",
        promotionHierarchy: ["Officer A", "Senior Officer A"],
      },
    });
    const post2 = await prisma.recruitmentPost.create({
      data: {
        slug: `${TEST_PREFIX}-post-2`,
        recruitmentId: rec2026.id,
        postName: "Test Inspector B",
        department: "Dept B",
        ministry: "Ministry B",
        postingLocations: "All India",
        responsibilities: "Inspection",
        promotionHierarchy: ["Inspector B", "Superintendent B"],
      },
    });
    expect(post1.recruitmentId).toBe(rec2026.id);
    expect(post2.recruitmentId).toBe(rec2026.id);

    // Multiple notifications under one recruitment cycle
    const n1 = await createNotification({
      recruitmentId: rec2026.id,
      title: "Original Notice",
      notificationNumber: `${TEST_PREFIX}-NOTIF-1`,
      notificationType: "ORIGINAL",
      publicationDate: new Date("2026-01-15"),
      description: "Initial recruitment notice",
      officialSourceUrl: "https://example.gov.in/n1.pdf",
    });
    const n2 = await createNotification({
      recruitmentId: rec2026.id,
      title: "Corrigendum I",
      notificationNumber: `${TEST_PREFIX}-NOTIF-2`,
      notificationType: "CORRIGENDUM",
      publicationDate: new Date("2026-01-25"),
      description: "Vacancy revision notice",
      officialSourceUrl: "https://example.gov.in/n2.pdf",
    });
    expect(n1.recruitmentId).toBe(rec2026.id);
    expect(n2.notificationType).toBe("CORRIGENDUM");
  });

  it("8-9. creates ImportJob, ImportFile (with duplicate checksum guard), and VerificationRecord history", async () => {
    const job = await createImportJob({
      importType: "COMPLETE_PROFILE",
      operationType: "CREATE",
      initiatedBy: `${TEST_PREFIX}-admin`,
      schemaVersion: "1.0.0",
      totalFiles: 1,
    });
    expect(job.status).toBe("PENDING");

    const file = await recordImportFile({
      importJobId: job.id,
      originalFilename: "ssc-cgl-2026.json",
      fileFormat: "json",
      fileChecksum: "sha256-abc123",
      targetSection: "COMPLETE_PROFILE",
      schemaVersion: "1.0.0",
      validationStatus: "VALID",
      persistenceStatus: "PERSISTED",
    });
    expect(file.importJobId).toBe(job.id);

    await expect(
      recordImportFile({
        importJobId: job.id,
        originalFilename: "ssc-cgl-2026-dup.json",
        fileFormat: "json",
        fileChecksum: "sha256-abc123",
        targetSection: "COMPLETE_PROFILE",
        schemaVersion: "1.0.0",
      })
    ).rejects.toThrow(DatabaseError);

    await recordVerificationAction({
      entityType: "Recruitment",
      entityId: `${TEST_PREFIX}-entity`,
      verificationStatus: "PENDING_REVIEW",
      sourceUrl: "https://ssc.gov.in",
      sourceTitle: "Official Notice",
      verifiedBy: `${TEST_PREFIX}-reviewer`,
      previousStatus: "DRAFT",
      currentStatus: "PENDING_REVIEW",
    });
    await recordVerificationAction({
      entityType: "Recruitment",
      entityId: `${TEST_PREFIX}-entity`,
      verificationStatus: "VERIFIED",
      sourceUrl: "https://ssc.gov.in",
      sourceTitle: "Official Notice",
      verifiedBy: `${TEST_PREFIX}-reviewer`,
      previousStatus: "PENDING_REVIEW",
      currentStatus: "VERIFIED",
    });

    const history = await listVerificationHistory("Recruitment", `${TEST_PREFIX}-entity`);
    expect(history).toHaveLength(2);
  });

  it("10-11. enforces foreign keys, onDelete: Restrict, and unique slugs", async () => {
    // Foreign key violation on non-existent recruitmentId
    await expect(
      prisma.recruitmentPost.create({
        data: {
          slug: `${TEST_PREFIX}-orphan-post`,
          recruitmentId: "non-existent-recruitment-id",
          postName: "Orphan",
          department: "None",
          ministry: "None",
          postingLocations: "None",
          responsibilities: "None",
          promotionHierarchy: [],
        },
      })
    ).rejects.toThrow();

    // Unique slug violation
    await expect(
      upsertOrganization({
        slug: `${TEST_PREFIX}-org`,
        name: "Duplicate Slug",
        shortName: "DUP",
        type: "Central Commission",
        website: "https://dup.gov.in",
        description: "Should fail if using create, or upsert updates cleanly; test direct create below",
      })
    ).resolves.toBeDefined();

    await expect(
      prisma.organization.create({
        data: {
          slug: `${TEST_PREFIX}-org`,
          name: "Duplicate Slug",
          shortName: "DUP",
          type: "Central Commission",
          website: "https://dup.gov.in",
          description: "Direct create must fail",
        },
      })
    ).rejects.toThrow();

    // onDelete: Restrict prevents deleting parent Organization with Examinations
    await expect(
      prisma.organization.delete({
        where: { slug: `${TEST_PREFIX}-org` },
      })
    ).rejects.toThrow();
  });

  it("12. enforces UserApplication active duplicate prevention while allowing archived history", async () => {
    const user = await prisma.userProfile.create({
      data: {
        id: `${TEST_PREFIX}-user`,
        fullName: "Test Aspirant",
        email: `${TEST_PREFIX}@examprofile.in`,
      },
    });
    const rec = await prisma.recruitment.findUniqueOrThrow({
      where: { slug: "ssc-cgl-2026" },
    });

    const first = await prisma.userApplication.create({
      data: {
        userId: user.id,
        recruitmentId: rec.id,
        status: "APPLIED",
        isArchived: false,
      },
    });

    // Second active application for same (userId, recruitmentId) must fail partial unique index
    await expect(
      prisma.userApplication.create({
        data: {
          userId: user.id,
          recruitmentId: rec.id,
          status: "INTERESTED",
          isArchived: false,
        },
      })
    ).rejects.toThrow();

    // Archiving the first allows creating a new active record while preserving history
    await prisma.userApplication.update({
      where: { id: first.id },
      data: { isArchived: true, archivedAt: new Date() },
    });
    const second = await prisma.userApplication.create({
      data: {
        userId: user.id,
        recruitmentId: rec.id,
        status: "APPLIED",
        isArchived: false,
      },
    });
    expect(second.id).not.toBe(first.id);
  });

  it("13-15. verifies transaction rollback and seeded data integrity", async () => {
    await expect(
      withDatabaseTransaction(async (tx) => {
        await tx.organization.create({
          data: {
            slug: `${TEST_PREFIX}-rollback-org`,
            name: "Rollback Org",
            shortName: "RBO",
            type: "PSU",
            website: "https://rbo.gov.in",
            description: "Must be rolled back",
          },
        });
        throw new Error("Simulated failure mid-transaction");
      })
    ).rejects.toThrow();

    const rolledBack = await prisma.organization.findUnique({
      where: { slug: `${TEST_PREFIX}-rollback-org` },
    });
    expect(rolledBack).toBeNull();

    // Verify seeded/live data integrity
    const seededSscCgl = await findRecruitmentBySlug("ssc-cgl-2026");
    expect(seededSscCgl).not.toBeNull();
    expect(typeof seededSscCgl?.isDemoData).toBe("boolean");
    expect(seededSscCgl?.examination.organization.shortName).toBe("SSC");
    expect(seededSscCgl?.posts.length).toBeGreaterThan(0);
    expect(seededSscCgl?.notifications.length).toBeGreaterThan(0);
  });
});
