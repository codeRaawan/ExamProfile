import { Prisma, RecruitmentCategory, VerificationStatus } from "@prisma/client";
import { getPrismaClient, withDatabaseTransaction } from "../prisma";
import { DatabaseError, mapPrismaError } from "../errors";
import type { ActorContext } from "./organizations";

export interface ExaminationUpsertInput {
  id?: string;
  slug: string;
  name: string;
  shortName: string;
  category: RecruitmentCategory;
  organizationId: string;
  conductingAuthority?: string | null;
  examUrl?: string | null;
  notificationPortalUrl?: string | null;
  syllabusUrl?: string | null;
  resultPortalUrl?: string | null;
  examType?: string | null;
  examMode?: string | null;
  languageAvailability?: string | null;
  defaultQualification?: string | null;
  defaultSelectionTemplate?: string | null;
  defaultSyllabusRef?: string | null;
  sourceMetadata?: string | null;
  verificationNotes?: string | null;
  isActive?: boolean;
  isArchived?: boolean;
  verificationStatus?: VerificationStatus;
  description: string;
  frequency: string;
}

export interface ListExaminationsQuery {
  search?: string;
  organizationId?: string;
  category?: RecruitmentCategory;
  status?: "active" | "inactive" | "archived" | "all";
  verificationStatus?: VerificationStatus;
  sortBy?: "name" | "organization" | "updatedAt";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export async function listExaminations(filters?: {
  organizationId?: string;
  category?: RecruitmentCategory;
  activeOnly?: boolean;
}) {
  const db = getPrismaClient();
  return db.examination.findMany({
    where: {
      ...(filters?.organizationId ? { organizationId: filters.organizationId } : {}),
      ...(filters?.category ? { category: filters.category } : {}),
      ...(filters?.activeOnly ? { isActive: true, isArchived: false } : {}),
    },
    orderBy: { name: "asc" },
    include: {
      organization: { select: { id: true, slug: true, shortName: true, name: true } },
      _count: { select: { recruitments: true } },
    },
  });
}

export async function listExaminationsPaginated(query: ListExaminationsQuery = {}) {
  const db = getPrismaClient();
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
  const q = query.search?.trim();

  const where: Prisma.ExaminationWhereInput = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { shortName: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { organization: { name: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(query.organizationId ? { organizationId: query.organizationId } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.verificationStatus ? { verificationStatus: query.verificationStatus } : {}),
    ...(query.status === "archived"
      ? { isArchived: true }
      : query.status === "inactive"
        ? { isArchived: false, isActive: false }
        : query.status === "all"
          ? {}
          : { isArchived: false }),
  };

  const orderBy: Prisma.ExaminationOrderByWithRelationInput =
    query.sortBy === "updatedAt"
      ? { updatedAt: query.sortOrder ?? "desc" }
      : query.sortBy === "organization"
        ? { organization: { shortName: query.sortOrder ?? "asc" } }
        : { name: query.sortOrder ?? "asc" };

  const [items, total] = await Promise.all([
    db.examination.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        organization: {
          select: { id: true, slug: true, name: true, shortName: true, logoUrl: true, isArchived: true },
        },
        _count: { select: { recruitments: true } },
      },
    }),
    db.examination.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getExaminationById(id: string) {
  const db = getPrismaClient();
  const exam = await db.examination.findUnique({
    where: { id },
    include: {
      organization: true,
      recruitments: {
        orderBy: { year: "desc" },
        select: { id: true, slug: true, title: true, year: true, status: true },
      },
      _count: { select: { recruitments: true } },
    },
  });
  if (!exam) return null;

  const auditLogs = await db.auditLog.findMany({
    where: { entityType: "Examination", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return { ...exam, auditLogs };
}

export async function findExaminationBySlug(slug: string) {
  const db = getPrismaClient();
  return db.examination.findUnique({
    where: { slug },
    include: {
      organization: true,
      recruitments: { orderBy: { year: "desc" } },
    },
  });
}

export async function findDuplicateExaminations(input: {
  organizationId?: string;
  name?: string;
  slug?: string;
  excludeId?: string;
}) {
  const db = getPrismaClient();
  const orConditions: Prisma.ExaminationWhereInput[] = [];
  if (input.slug) orConditions.push({ slug: input.slug.trim().toLowerCase() });
  if (input.name && input.organizationId) {
    orConditions.push({
      organizationId: input.organizationId,
      name: { equals: input.name.trim(), mode: "insensitive" },
    });
  }
  if (orConditions.length === 0) return [];

  return db.examination.findMany({
    where: {
      OR: orConditions,
      ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
    },
    select: {
      id: true,
      name: true,
      shortName: true,
      slug: true,
      organizationId: true,
      isArchived: true,
    },
  });
}

export async function createExamination(input: ExaminationUpsertInput, actor: ActorContext) {
  return withDatabaseTransaction(async (tx) => {
    const parentOrg = await tx.organization.findUnique({ where: { id: input.organizationId } });
    if (!parentOrg) {
      throw new DatabaseError("DB_FOREIGN_KEY_VIOLATION", "Parent organisation does not exist.", 400);
    }
    if (parentOrg.isArchived) {
      throw new DatabaseError(
        "DB_FOREIGN_KEY_VIOLATION",
        "Cannot create an examination under an archived organisation.",
        409
      );
    }

    const created = await tx.examination.create({
      data: {
        ...(input.id ? { id: input.id } : {}),
        slug: input.slug.trim().toLowerCase(),
        name: input.name.trim(),
        shortName: input.shortName.trim(),
        category: input.category,
        organizationId: input.organizationId,
        conductingAuthority: input.conductingAuthority || null,
        examUrl: input.examUrl || null,
        notificationPortalUrl: input.notificationPortalUrl || null,
        syllabusUrl: input.syllabusUrl || null,
        resultPortalUrl: input.resultPortalUrl || null,
        examType: input.examType || null,
        examMode: input.examMode || null,
        languageAvailability: input.languageAvailability || null,
        defaultQualification: input.defaultQualification || null,
        defaultSelectionTemplate: input.defaultSelectionTemplate || null,
        defaultSyllabusRef: input.defaultSyllabusRef || null,
        sourceMetadata: input.sourceMetadata || null,
        verificationNotes: input.verificationNotes || null,
        isActive: input.isActive ?? true,
        isArchived: false,
        verificationStatus: input.verificationStatus ?? "UNVERIFIED",
        description: input.description.trim(),
        frequency: input.frequency.trim(),
        createdBy: actor.actorId,
        updatedBy: actor.actorId,
      },
      include: { organization: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        action: "EXAMINATION_CREATED",
        entityType: "Examination",
        entityId: created.id,
        detail: `Created examination ${created.shortName} (${created.slug}) under ${parentOrg.shortName}.`,
      },
    });

    return created;
  });
}

export async function updateExamination(
  id: string,
  input: Partial<ExaminationUpsertInput>,
  actor: ActorContext,
  options?: { confirmParentReassignment?: boolean }
) {
  return withDatabaseTransaction(async (tx) => {
    const existing = await tx.examination.findUnique({
      where: { id },
      include: { _count: { select: { recruitments: true } } },
    });
    if (!existing) {
      throw new DatabaseError("DB_RECORD_NOT_FOUND", "Examination not found.", 404);
    }

    const isParentChanging =
      input.organizationId !== undefined && input.organizationId !== existing.organizationId;

    if (isParentChanging) {
      if (actor.actorRole !== "SUPER_ADMIN") {
        throw new DatabaseError(
          "DB_UNSAFE_TARGET",
          "Only SUPER_ADMIN may reassign an examination to a different organisation.",
          403
        );
      }
      if (existing._count.recruitments > 0 && !options?.confirmParentReassignment) {
        throw new DatabaseError(
          "DB_FOREIGN_KEY_VIOLATION",
          `Examination has ${existing._count.recruitments} recruitment cycle(s). Explicit confirmParentReassignment is required.`,
          409
        );
      }
      const nextOrg = await tx.organization.findUnique({ where: { id: input.organizationId } });
      if (!nextOrg || nextOrg.isArchived) {
        throw new DatabaseError(
          "DB_FOREIGN_KEY_VIOLATION",
          "Target parent organisation does not exist or is archived.",
          409
        );
      }
    }

    const updated = await tx.examination.update({
      where: { id },
      data: {
        ...(input.slug !== undefined ? { slug: input.slug.trim().toLowerCase() } : {}),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.shortName !== undefined ? { shortName: input.shortName.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.organizationId !== undefined ? { organizationId: input.organizationId } : {}),
        ...(input.conductingAuthority !== undefined
          ? { conductingAuthority: input.conductingAuthority || null }
          : {}),
        ...(input.examUrl !== undefined ? { examUrl: input.examUrl || null } : {}),
        ...(input.notificationPortalUrl !== undefined
          ? { notificationPortalUrl: input.notificationPortalUrl || null }
          : {}),
        ...(input.syllabusUrl !== undefined ? { syllabusUrl: input.syllabusUrl || null } : {}),
        ...(input.resultPortalUrl !== undefined
          ? { resultPortalUrl: input.resultPortalUrl || null }
          : {}),
        ...(input.examType !== undefined ? { examType: input.examType || null } : {}),
        ...(input.examMode !== undefined ? { examMode: input.examMode || null } : {}),
        ...(input.languageAvailability !== undefined
          ? { languageAvailability: input.languageAvailability || null }
          : {}),
        ...(input.defaultQualification !== undefined
          ? { defaultQualification: input.defaultQualification || null }
          : {}),
        ...(input.defaultSelectionTemplate !== undefined
          ? { defaultSelectionTemplate: input.defaultSelectionTemplate || null }
          : {}),
        ...(input.defaultSyllabusRef !== undefined
          ? { defaultSyllabusRef: input.defaultSyllabusRef || null }
          : {}),
        ...(input.sourceMetadata !== undefined ? { sourceMetadata: input.sourceMetadata || null } : {}),
        ...(input.verificationNotes !== undefined
          ? { verificationNotes: input.verificationNotes || null }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.verificationStatus !== undefined ? { verificationStatus: input.verificationStatus } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.frequency !== undefined ? { frequency: input.frequency.trim() } : {}),
        updatedBy: actor.actorId,
      },
      include: { organization: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        action: isParentChanging ? "EXAMINATION_PARENT_REASSIGNED" : "EXAMINATION_UPDATED",
        entityType: "Examination",
        entityId: updated.id,
        detail: isParentChanging
          ? `Reassigned examination ${updated.shortName} from ${existing.organizationId} to ${updated.organizationId}.`
          : `Updated examination ${updated.shortName} (${updated.slug}).`,
      },
    });

    return updated;
  });
}

export async function archiveExamination(id: string, actor: ActorContext) {
  return withDatabaseTransaction(async (tx) => {
    const updated = await tx.examination.update({
      where: { id },
      data: {
        isArchived: true,
        isActive: false,
        archivedAt: new Date(),
        updatedBy: actor.actorId,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        action: "EXAMINATION_ARCHIVED",
        entityType: "Examination",
        entityId: updated.id,
        detail: `Archived examination ${updated.shortName} while preserving recruitment history.`,
      },
    });
    return updated;
  });
}

export async function reactivateExamination(id: string, actor: ActorContext) {
  return withDatabaseTransaction(async (tx) => {
    const updated = await tx.examination.update({
      where: { id },
      data: {
        isArchived: false,
        isActive: true,
        archivedAt: null,
        updatedBy: actor.actorId,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        action: "EXAMINATION_REACTIVATED",
        entityType: "Examination",
        entityId: updated.id,
        detail: `Reactivated examination ${updated.shortName}.`,
      },
    });
    return updated;
  });
}

export async function upsertExamination(
  input: ExaminationUpsertInput,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.examination.upsert({
      where: { slug: input.slug },
      create: {
        ...(input.id ? { id: input.id } : {}),
        slug: input.slug,
        name: input.name,
        shortName: input.shortName,
        category: input.category,
        organizationId: input.organizationId,
        conductingAuthority: input.conductingAuthority ?? null,
        examUrl: input.examUrl ?? null,
        languageAvailability: input.languageAvailability ?? null,
        isActive: input.isActive ?? true,
        verificationStatus: input.verificationStatus ?? "ILLUSTRATIVE_DEMO",
        description: input.description,
        frequency: input.frequency,
      },
      update: {
        name: input.name,
        shortName: input.shortName,
        category: input.category,
        organizationId: input.organizationId,
        conductingAuthority: input.conductingAuthority ?? undefined,
        examUrl: input.examUrl ?? undefined,
        languageAvailability: input.languageAvailability ?? undefined,
        isActive: input.isActive ?? undefined,
        verificationStatus: input.verificationStatus ?? undefined,
        description: input.description,
        frequency: input.frequency,
      },
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}
