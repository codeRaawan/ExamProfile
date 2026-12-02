// @vitest-environment node
import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  archiveExamination,
  archiveOrganisation,
  createExamination,
  createOrganisation,
  findDuplicateExaminations,
  findDuplicateOrganisations,
  getExaminationById,
  getOrganisationById,
  listExaminationsPaginated,
  listOrganisations,
  reactivateExamination,
  reactivateOrganisation,
  safeDeleteOrganisation,
  updateExamination,
  updateOrganisation,
} from "@/lib/db/repositories";
import {
  canManageOrganisation,
  createUserSession,
  hashPassword,
  hasPermission,
  resolveSessionToken,
  revokeAllUserSessions,
} from "@/lib/auth";
import {
  examinationCreateSchema,
  organisationCreateSchema,
} from "@/lib/validators/organisationExamination";
import { DatabaseError } from "@/lib/db/errors";

const TAG = `s4-${Date.now()}`;
const prisma = getPrismaClient();

describe("Stage 4 Organisation, Examination & Resource-Scoped RBAC", () => {
  const orgIds: string[] = [];
  const examIds: string[] = [];
  const userIds: string[] = [];

  afterAll(async () => {
    if (examIds.length > 0) {
      await prisma.examination.deleteMany({ where: { id: { in: examIds } } });
    }
    if (orgIds.length > 0) {
      await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    }
    if (userIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
  });

  it("validates URLs, creates, retrieves, updates, archives, reactivates, searches, paginates, and safely protects organisations", async () => {
    const badUrl = organisationCreateSchema.safeParse({
      name: "Bad URL Org",
      slug: `${TAG}-bad-url`,
      shortName: "BAD",
      type: "Central Commission",
      description: "Invalid URL test description.",
      website: "ftp://invalid.example.com",
    });
    expect(badUrl.success).toBe(false);

    const org = await createOrganisation(
      {
        name: `Test Commission ${TAG}`,
        slug: `${TAG}-comm`,
        shortName: `TC-${TAG}`,
        type: "Central Commission",
        website: "https://example.gov.in",
        description: "Stage 4 test recruiting organisation.",
      },
      { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
    );
    orgIds.push(org.id);

    const fetched = await getOrganisationById(org.id);
    expect(fetched?.slug).toBe(`${TAG}-comm`);

    const updated = await updateOrganisation(
      org.id,
      { headquarters: "New Delhi" },
      { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
    );
    expect(updated.headquarters).toBe("New Delhi");

    // Duplicate detection & unique slug rejection
    const dups = await findDuplicateOrganisations({ slug: `${TAG}-comm`, name: org.name });
    expect(dups.length).toBeGreaterThan(0);

    await expect(
      createOrganisation(
        {
          name: "Another Name",
          slug: `${TAG}-comm`,
          shortName: "DUP",
          type: "Central Commission",
          website: "https://dup.gov.in",
          description: "Duplicate slug must reject.",
        },
        { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
      )
    ).rejects.toThrow(DatabaseError);

    // Search, filter & pagination
    const searchRes = await listOrganisations({ search: TAG, page: 1, pageSize: 5 });
    expect(searchRes.total).toBe(1);
    expect(searchRes.items[0].id).toBe(org.id);

    // Archive & reactivate
    const archived = await archiveOrganisation(org.id, { actorId: "stage4-test", actorRole: "SUPER_ADMIN" });
    expect(archived.isArchived).toBe(true);
    expect((await listOrganisations({ search: TAG, status: "active" })).total).toBe(0);
    expect((await listOrganisations({ search: TAG, status: "archived" })).total).toBe(1);

    const reactivated = await reactivateOrganisation(org.id, { actorId: "stage4-test", actorRole: "SUPER_ADMIN" });
    expect(reactivated.isArchived).toBe(false);
  });

  it("enforces mandatory active parent organisation, exam CRUD, archive, duplicate detection, and safe parent reassignment", async () => {
    const orgA = await createOrganisation(
      {
        name: `Org Alpha ${TAG}`,
        slug: `${TAG}-alpha`,
        shortName: `ALPHA-${TAG}`,
        type: "State PSC",
        website: "https://alpha.gov.in",
        description: "Org Alpha for exam tests.",
      },
      { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
    );
    const orgB = await createOrganisation(
      {
        name: `Org Beta ${TAG}`,
        slug: `${TAG}-beta`,
        shortName: `BETA-${TAG}`,
        type: "State PSC",
        website: "https://beta.gov.in",
        description: "Org Beta for exam tests.",
      },
      { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
    );
    orgIds.push(orgA.id, orgB.id);

    // Reject missing parent org
    expect(
      examinationCreateSchema.safeParse({
        organizationId: "",
        name: "No Org",
        slug: `${TAG}-no-org`,
        shortName: "NO",
        category: "SSC",
        description: "Missing organisation.",
      }).success
    ).toBe(false);

    await expect(
      createExamination(
        {
          organizationId: "non-existent-org",
          name: "Bad Parent",
          slug: `${TAG}-bad-parent`,
          shortName: "BP",
          category: "SSC",
          description: "Invalid organisation ID.",
          frequency: "Annual",
        },
        { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
      )
    ).rejects.toThrow(DatabaseError);

    // Reject archived parent org
    await archiveOrganisation(orgB.id, { actorId: "stage4-test", actorRole: "SUPER_ADMIN" });
    await expect(
      createExamination(
        {
          organizationId: orgB.id,
          name: "Archived Parent Exam",
          slug: `${TAG}-arch-parent`,
          shortName: "APE",
          category: "BPSC",
          description: "Must fail under archived org.",
          frequency: "Annual",
        },
        { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
      )
    ).rejects.toThrow(DatabaseError);
    await reactivateOrganisation(orgB.id, { actorId: "stage4-test", actorRole: "SUPER_ADMIN" });

    // Create valid exam under orgA
    const exam = await createExamination(
      {
        organizationId: orgA.id,
        name: `Alpha Combined Exam ${TAG}`,
        slug: `${TAG}-alpha-exam`,
        shortName: `ACE-${TAG}`,
        category: "BPSC",
        description: "Valid exam under Alpha.",
        frequency: "Annual",
      },
      { actorId: "stage4-test", actorRole: "SUPER_ADMIN" }
    );
    examIds.push(exam.id);

    // Delete prevention on orgA while exam exists
    await expect(
      safeDeleteOrganisation(orgA.id, { actorId: "stage4-test", actorRole: "SUPER_ADMIN" })
    ).rejects.toThrow(DatabaseError);

    // Duplicate detection & unique slug
    const examDups = await findDuplicateExaminations({
      organizationId: orgA.id,
      name: exam.name,
      slug: exam.slug,
    });
    expect(examDups.length).toBeGreaterThan(0);

    // Search, filter & pagination
    const listRes = await listExaminationsPaginated({
      organizationId: orgA.id,
      search: TAG,
      page: 1,
      pageSize: 5,
    });
    expect(listRes.total).toBe(1);

    // Archive & reactivate
    const archExam = await archiveExamination(exam.id, { actorId: "stage4-test", actorRole: "SUPER_ADMIN" });
    expect(archExam.isArchived).toBe(true);
    const reactExam = await reactivateExamination(exam.id, { actorId: "stage4-test", actorRole: "SUPER_ADMIN" });
    expect(reactExam.isArchived).toBe(false);

    // Prevent non-SUPER_ADMIN parent reassignment
    await expect(
      updateExamination(
        exam.id,
        { organizationId: orgB.id },
        { actorId: "stage4-admin", actorRole: "ADMIN" }
      )
    ).rejects.toThrow(DatabaseError);

    // Existing seeded recruitment relationship remains intact
    const sscCgl = await getExaminationById("exam-ssc-cgl");
    expect(sscCgl?._count.recruitments).toBeGreaterThan(0);
  });

  it("enforces Candidate, Scoped Admin, and Super Admin resource permissions", async () => {
    const candidate = await prisma.user.create({
      data: {
        name: "Candidate",
        email: `${TAG}-cand@test.in`,
        passwordHash: hashPassword("Pass1234"),
        role: "CANDIDATE",
      },
    });
    const scopedAdmin = await prisma.user.create({
      data: {
        name: "Scoped Admin",
        email: `${TAG}-admin@test.in`,
        passwordHash: hashPassword("Pass1234"),
        role: "ADMIN",
      },
    });
    const superAdmin = await prisma.user.create({
      data: {
        name: "Super Admin",
        email: `${TAG}-super@test.in`,
        passwordHash: hashPassword("Pass1234"),
        role: "SUPER_ADMIN",
      },
    });
    userIds.push(candidate.id, scopedAdmin.id, superAdmin.id);

    await prisma.adminPermissionAssignment.createMany({
      data: [
        {
          userId: scopedAdmin.id,
          permission: "ORGANISATION_MANAGE",
          organizationId: "org-bpsc",
          assignedBy: superAdmin.id,
        },
        {
          userId: scopedAdmin.id,
          permission: "EXAMINATION_MANAGE",
          organizationId: "org-bpsc",
          assignedBy: superAdmin.id,
        },
      ],
    });

    const [sCand, sAdmin, sSuper] = await Promise.all([
      createUserSession(candidate.id),
      createUserSession(scopedAdmin.id),
      createUserSession(superAdmin.id),
    ]);
    const [uCand, uAdmin, uSuper] = await Promise.all([
      resolveSessionToken(sCand.rawToken),
      resolveSessionToken(sAdmin.rawToken),
      resolveSessionToken(sSuper.rawToken),
    ]);

    expect(canManageOrganisation(uCand!, "org-bpsc")).toBe(false);
    expect(hasPermission(uCand!, "EXAMINATION_MANAGE", { organizationId: "org-bpsc" })).toBe(false);

    expect(canManageOrganisation(uAdmin!, "org-bpsc")).toBe(true);
    expect(hasPermission(uAdmin!, "EXAMINATION_MANAGE", { organizationId: "org-bpsc" })).toBe(true);
    expect(canManageOrganisation(uAdmin!, "org-ssc")).toBe(false);
    expect(hasPermission(uAdmin!, "EXAMINATION_MANAGE", { organizationId: "org-ssc" })).toBe(false);

    expect(canManageOrganisation(uSuper!, "org-ssc")).toBe(true);
    expect(hasPermission(uSuper!, "EXAMINATION_MANAGE", { organizationId: "org-ssc" })).toBe(true);

    await Promise.all([
      revokeAllUserSessions(candidate.id),
      revokeAllUserSessions(scopedAdmin.id),
      revokeAllUserSessions(superAdmin.id),
    ]);
  });
});
