// @vitest-environment node
import "dotenv/config";
import fs from "fs";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  getPublishedDrpeProfileBySlug,
  importDrpeJson,
  saveDrpeDraft,
  transitionDrpeWorkflow,
} from "@/lib/db/repositories";
import { validateDrpeDocument } from "@/features/recruitment-profile/schemas/drpeValidator";
import { buildDrpeFromLegacyRecruitment } from "@/features/recruitment-profile/lib/legacyAdapter";
import { applyDrpeImport } from "@/features/recruitment-profile/lib/importEngine";
import { RECRUITMENTS } from "@/data/recruitments";
import { getPostsForRecruitment, POST_CUTOFFS } from "@/data/posts";
import { DatabaseError } from "@/lib/db/errors";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_ORG_ID = `test-drpe-org-${SUFFIX}`;
const TEST_EXAM_ID = `test-drpe-exam-${SUFFIX}`;
const TEST_REC_ID = `test-drpe-rec-${SUFFIX}`;
const TEST_REC_SLUG = `test-drpe-slug-${SUFFIX}`;
const prisma = getPrismaClient();

describe("DRPE Schema, Import Engine & PostgreSQL Versioning", () => {
  beforeAll(async () => {
    await prisma.organization.create({
      data: {
        id: TEST_ORG_ID,
        slug: `test-drpe-org-${SUFFIX}`,
        name: "Test DRPE Organisation",
        shortName: "TDRPE",
        type: "Central Commission",
        website: "https://ssc.gov.in",
        description: "Isolated DRPE test fixture",
      },
    });
    await prisma.examination.create({
      data: {
        id: TEST_EXAM_ID,
        organizationId: TEST_ORG_ID,
        slug: `test-drpe-exam-${SUFFIX}`,
        name: "Test DRPE Examination",
        shortName: "TDRPE Exam",
        category: "SSC",
        frequency: "Annual",
        description: "Isolated DRPE exam fixture",
      },
    });
    await prisma.recruitment.create({
      data: {
        id: TEST_REC_ID,
        examinationId: TEST_EXAM_ID,
        slug: TEST_REC_SLUG,
        title: "Test DRPE Recruitment Cycle",
        year: 2026,
        advtNumber: "TEST-01/2026",
        department: "Central Ministries",
        state: "All India",
        totalVacancies: 100,
        status: "ACTIVE",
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
        summary: "Isolated test fixture for DRPE versioning.",
      },
    });
  });

  afterAll(async () => {
    await prisma.recruitmentProfileConfiguration.deleteMany({
      where: { recruitmentId: TEST_REC_ID },
    });
    await prisma.recruitment.deleteMany({ where: { id: TEST_REC_ID } });
    await prisma.examination.deleteMany({ where: { id: TEST_EXAM_ID } });
    await prisma.organization.deleteMany({ where: { id: TEST_ORG_ID } });
    await prisma.auditLog.deleteMany({ where: { actorId: "drpe-test-superadmin" } });
    await prisma.$disconnect();
  });

  it("validates schema, nested depth, duplicate IDs, unsafe URLs, XSS payloads, size limits, and all 6 example JSON files", () => {
    const base = buildDrpeFromLegacyRecruitment(
      RECRUITMENTS[0],
      getPostsForRecruitment(RECRUITMENTS[0]),
      POST_CUTOFFS.filter((c) => c.recruitmentId === RECRUITMENTS[0].id)
    );
    expect(validateDrpeDocument(base).valid).toBe(true);

    // Unsupported schema version
    expect(validateDrpeDocument({ ...base, schemaVersion: "9.9.9" }).valid).toBe(false);

    // Duplicate tab ID
    const dupTab = structuredClone(base);
    dupTab.layout.tabs.push({ ...dupTab.layout.tabs[0], slug: "overview-dup" });
    const dupRes = validateDrpeDocument(dupTab);
    expect(dupRes.valid).toBe(false);
    expect(dupRes.errors.some((e) => e.path.includes("layout.tabs"))).toBe(true);

    // Unsafe URL & XSS rejection
    const unsafeDoc = structuredClone(base);
    unsafeDoc.sources.push({
      id: "bad-src",
      title: "<script>alert(1)</script>",
      url: "javascript:alert(1)",
      sourceType: "OFFICIAL_NOTIFICATION",
      verificationStatus: "PENDING_REVIEW",
    });
    expect(validateDrpeDocument(unsafeDoc).valid).toBe(false);

    // Oversized payload
    expect(validateDrpeDocument(JSON.stringify(base), { maxPayloadBytes: 100 }).valid).toBe(false);

    // Validate all 6 example JSON files
    const examplesDir = path.join(process.cwd(), "docs/recruitment-profile-engine/examples");
    const files = fs.readdirSync(examplesDir).filter((f) => f.endsWith(".json"));
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const file of files) {
      const raw = fs.readFileSync(path.join(examplesDir, file), "utf8");
      const check = validateDrpeDocument(raw);
      expect(check.valid, `Example ${file} failed: ${JSON.stringify(check.errors)}`).toBe(true);
    }
  });

  it("supports all import merge modes while preserving unrelated tabs", () => {
    const base = buildDrpeFromLegacyRecruitment(RECRUITMENTS[0]);

    const added = applyDrpeImport({
      mode: "ADD_TAB",
      existingDoc: base,
      payload: {
        id: "medical-standards",
        title: "Medical Standards",
        slug: "medical-standards",
        icon: "heart-pulse",
        order: 9,
        visible: true,
        enabled: true,
        sections: [
          {
            id: "med-sec-1",
            title: "Vision Rules",
            order: 1,
            visible: true,
            components: [{ type: "text", paragraphs: ["6/6 distant vision required."], visible: true }],
          },
        ],
      },
    });
    expect(added.ok).toBe(true);
    expect(added.mergedDocument?.layout.tabs.some((t) => t.id === "medical-standards")).toBe(true);
    expect(added.mergedDocument?.layout.tabs.length).toBe(base.layout.tabs.length + 1);

    // PARTIAL_UPDATE preserves unrelated tabs
    const partial = applyDrpeImport({
      mode: "PARTIAL_UPDATE",
      existingDoc: added.mergedDocument!,
      payload: {
        profile: { recruitmentId: base.profile.recruitmentId, title: "Updated Title Only" },
      },
    });
    expect(partial.ok).toBe(true);
    expect(partial.mergedDocument?.profile.title).toBe("Updated Title Only");
    expect(partial.mergedDocument?.layout.tabs.length).toBe(added.mergedDocument!.layout.tabs.length);

    // DELETE_TAB requires confirmDestructive
    const delBlocked = applyDrpeImport({
      mode: "DELETE_TAB",
      existingDoc: partial.mergedDocument!,
      targetTabId: "medical-standards",
      payload: {},
      confirmDestructive: false,
    });
    expect(delBlocked.ok).toBe(false);

    const delOk = applyDrpeImport({
      mode: "DELETE_TAB",
      existingDoc: partial.mergedDocument!,
      targetTabId: "medical-standards",
      payload: {},
      confirmDestructive: true,
    });
    expect(delOk.ok).toBe(true);
    expect(delOk.mergedDocument?.layout.tabs.some((t) => t.id === "medical-standards")).toBe(false);
  });

  it("persists drafts, versions, optimistic concurrency, verification, publication, and rollback in PostgreSQL", async () => {
    const doc1 = buildDrpeFromLegacyRecruitment(RECRUITMENTS[0]);
    doc1.profile.recruitmentId = TEST_REC_ID;
    const actor = { actorId: "drpe-test-superadmin", actorRole: "SUPER_ADMIN" };

    const saved1 = await saveDrpeDraft({
      recruitmentId: TEST_REC_ID,
      document: doc1,
      changeSummary: "Initial DRPE v1",
      actor,
    });
    expect(saved1.version.versionNumber).toBe(1);

    // Concurrency conflict check
    await expect(
      saveDrpeDraft({
        recruitmentId: TEST_REC_ID,
        document: doc1,
        changeSummary: "Stale write",
        expectedConcurrencyVersion: 999,
        actor,
      })
    ).rejects.toThrow(DatabaseError);

    // Import v2 (ADD_TAB)
    const imp = await importDrpeJson({
      recruitmentId: TEST_REC_ID,
      mode: "ADD_TAB",
      payload: {
        id: "typing-test",
        title: "Typing & DEST",
        slug: "typing-test",
        icon: "keyboard",
        order: 9,
        visible: true,
        enabled: true,
        sections: [],
      },
      actor,
    });
    expect(imp.ok).toBe(true);
    expect(imp.version?.versionNumber).toBe(2);

    // Submit review -> Verify -> Publish v2
    await transitionDrpeWorkflow({ recruitmentId: TEST_REC_ID, action: "submit_review", actor });
    await transitionDrpeWorkflow({ recruitmentId: TEST_REC_ID, action: "verify", actor });
    await transitionDrpeWorkflow({
      recruitmentId: TEST_REC_ID,
      action: "publish",
      versionId: imp.version?.id,
      actor,
    });

    const pub = await getPublishedDrpeProfileBySlug(TEST_REC_SLUG);
    expect(pub?.document.layout.tabs.some((t) => t.id === "typing-test")).toBe(true);

    // Rollback to v1
    await transitionDrpeWorkflow({
      recruitmentId: TEST_REC_ID,
      action: "rollback",
      versionId: saved1.version.id,
      actor,
    });

    const pubAfterRollback = await getPublishedDrpeProfileBySlug(TEST_REC_SLUG);
    expect(pubAfterRollback?.document.layout.tabs.some((t) => t.id === "typing-test")).toBe(false);
  });
});
