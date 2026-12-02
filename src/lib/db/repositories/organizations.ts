import { Prisma, VerificationStatus } from "@prisma/client";
import { getPrismaClient, withDatabaseTransaction } from "../prisma";
import { DatabaseError, mapPrismaError } from "../errors";

export interface OrganizationUpsertInput {
  id?: string;
  slug: string;
  name: string;
  shortName: string;
  type: string;
  website: string;
  portalUrl?: string | null;
  headquarters?: string | null;
  state?: string | null;
  city?: string | null;
  contactInfo?: string | null;
  logoUrl?: string | null;
  isActive?: boolean;
  isArchived?: boolean;
  verificationStatus?: VerificationStatus;
  officialSourceUrl?: string | null;
  sourceTitle?: string | null;
  verificationNotes?: string | null;
  sourceMetadata?: string | null;
  description: string;
}

export interface ActorContext {
  actorId: string;
  actorRole: string;
}

export interface ListOrganisationsQuery {
  search?: string;
  type?: string;
  status?: "active" | "inactive" | "archived" | "all";
  verificationStatus?: VerificationStatus;
  sortBy?: "name" | "createdAt" | "updatedAt" | "examinationCount";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export async function listOrganizations(options?: { activeOnly?: boolean }) {
  const db = getPrismaClient();
  return db.organization.findMany({
    where: options?.activeOnly ? { isActive: true, isArchived: false } : undefined,
    orderBy: { name: "asc" },
    include: {
      _count: { select: { examinations: true } },
    },
  });
}

export async function listOrganisations(query: ListOrganisationsQuery = {}) {
  const db = getPrismaClient();
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
  const q = query.search?.trim();

  const where: Prisma.OrganizationWhereInput = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { shortName: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { type: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.verificationStatus ? { verificationStatus: query.verificationStatus } : {}),
    ...(query.status === "archived"
      ? { isArchived: true }
      : query.status === "inactive"
        ? { isArchived: false, isActive: false }
        : query.status === "all"
          ? {}
          : { isArchived: false }),
  };

  const orderBy: Prisma.OrganizationOrderByWithRelationInput =
    query.sortBy === "createdAt"
      ? { createdAt: query.sortOrder ?? "desc" }
      : query.sortBy === "updatedAt"
        ? { updatedAt: query.sortOrder ?? "desc" }
        : query.sortBy === "examinationCount"
          ? { examinations: { _count: query.sortOrder ?? "desc" } }
          : { name: query.sortOrder ?? "asc" };

  const [items, total] = await Promise.all([
    db.organization.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        _count: { select: { examinations: true } },
      },
    }),
    db.organization.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getOrganisationById(id: string) {
  const db = getPrismaClient();
  const org = await db.organization.findUnique({
    where: { id },
    include: {
      examinations: {
        orderBy: { name: "asc" },
        include: {
          _count: { select: { recruitments: true } },
        },
      },
      _count: { select: { examinations: true } },
    },
  });
  if (!org) return null;

  const auditLogs = await db.auditLog.findMany({
    where: { entityType: "Organization", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const recruitmentCount = org.examinations.reduce((sum, e) => sum + e._count.recruitments, 0);
  return { ...org, recruitmentCount, auditLogs };
}

export async function findOrganizationBySlug(slug: string) {
  const db = getPrismaClient();
  return db.organization.findUnique({
    where: { slug },
    include: {
      examinations: {
        where: { isArchived: false },
        orderBy: { name: "asc" },
      },
    },
  });
}

export async function findDuplicateOrganisations(input: {
  name?: string;
  slug?: string;
  website?: string;
  excludeId?: string;
}) {
  const db = getPrismaClient();
  const orConditions: Prisma.OrganizationWhereInput[] = [];
  if (input.slug) orConditions.push({ slug: input.slug.trim().toLowerCase() });
  if (input.name) orConditions.push({ name: { equals: input.name.trim(), mode: "insensitive" } });
  if (input.website) orConditions.push({ website: { equals: input.website.trim(), mode: "insensitive" } });
  if (orConditions.length === 0) return [];

  return db.organization.findMany({
    where: {
      OR: orConditions,
      ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
    },
    select: { id: true, name: true, shortName: true, slug: true, website: true, isArchived: true },
  });
}

export async function createOrganisation(input: OrganizationUpsertInput, actor: ActorContext) {
  return withDatabaseTransaction(async (tx) => {
    const created = await tx.organization.create({
      data: {
        ...(input.id ? { id: input.id } : {}),
        slug: input.slug.trim().toLowerCase(),
        name: input.name.trim(),
        shortName: input.shortName.trim(),
        type: input.type.trim(),
        website: input.website.trim(),
        portalUrl: input.portalUrl || null,
        headquarters: input.headquarters || null,
        state: input.state || null,
        city: input.city || null,
        contactInfo: input.contactInfo || null,
        logoUrl: input.logoUrl || null,
        isActive: input.isActive ?? true,
        isArchived: false,
        verificationStatus: input.verificationStatus ?? "UNVERIFIED",
        officialSourceUrl: input.officialSourceUrl || null,
        sourceTitle: input.sourceTitle || null,
        verificationNotes: input.verificationNotes || null,
        sourceMetadata: input.sourceMetadata || null,
        description: input.description.trim(),
        createdBy: actor.actorId,
        updatedBy: actor.actorId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        action: "ORGANISATION_CREATED",
        entityType: "Organization",
        entityId: created.id,
        detail: `Created organisation ${created.shortName} (${created.slug}).`,
      },
    });

    return created;
  });
}

export async function updateOrganisation(
  id: string,
  input: Partial<OrganizationUpsertInput>,
  actor: ActorContext
) {
  return withDatabaseTransaction(async (tx) => {
    const updated = await tx.organization.update({
      where: { id },
      data: {
        ...(input.slug !== undefined ? { slug: input.slug.trim().toLowerCase() } : {}),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.shortName !== undefined ? { shortName: input.shortName.trim() } : {}),
        ...(input.type !== undefined ? { type: input.type.trim() } : {}),
        ...(input.website !== undefined ? { website: input.website.trim() } : {}),
        ...(input.portalUrl !== undefined ? { portalUrl: input.portalUrl || null } : {}),
        ...(input.headquarters !== undefined ? { headquarters: input.headquarters || null } : {}),
        ...(input.state !== undefined ? { state: input.state || null } : {}),
        ...(input.city !== undefined ? { city: input.city || null } : {}),
        ...(input.contactInfo !== undefined ? { contactInfo: input.contactInfo || null } : {}),
        ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl || null } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.verificationStatus !== undefined ? { verificationStatus: input.verificationStatus } : {}),
        ...(input.officialSourceUrl !== undefined
          ? { officialSourceUrl: input.officialSourceUrl || null }
          : {}),
        ...(input.sourceTitle !== undefined ? { sourceTitle: input.sourceTitle || null } : {}),
        ...(input.verificationNotes !== undefined
          ? { verificationNotes: input.verificationNotes || null }
          : {}),
        ...(input.sourceMetadata !== undefined ? { sourceMetadata: input.sourceMetadata || null } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        updatedBy: actor.actorId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        action: "ORGANISATION_UPDATED",
        entityType: "Organization",
        entityId: updated.id,
        detail: `Updated organisation ${updated.shortName} (${updated.slug}).`,
      },
    });

    return updated;
  });
}

export async function archiveOrganisation(id: string, actor: ActorContext) {
  return withDatabaseTransaction(async (tx) => {
    const updated = await tx.organization.update({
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
        action: "ORGANISATION_ARCHIVED",
        entityType: "Organization",
        entityId: updated.id,
        detail: `Archived organisation ${updated.shortName} while preserving examination history.`,
      },
    });
    return updated;
  });
}

export async function reactivateOrganisation(id: string, actor: ActorContext) {
  return withDatabaseTransaction(async (tx) => {
    const updated = await tx.organization.update({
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
        action: "ORGANISATION_REACTIVATED",
        entityType: "Organization",
        entityId: updated.id,
        detail: `Reactivated organisation ${updated.shortName}.`,
      },
    });
    return updated;
  });
}

export async function safeDeleteOrganisation(id: string, actor: ActorContext) {
  const db = getPrismaClient();
  const examCount = await db.examination.count({ where: { organizationId: id } });
  if (examCount > 0) {
    throw new DatabaseError(
      "DB_FOREIGN_KEY_VIOLATION",
      `Cannot delete organisation because ${examCount} examination(s) depend on it. Archive it instead.`,
      409
    );
  }

  return withDatabaseTransaction(async (tx) => {
    const deleted = await tx.organization.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        action: "ORGANISATION_DELETED",
        entityType: "Organization",
        entityId: id,
        detail: `Safely deleted organisation ${deleted.shortName} (no dependent examinations).`,
      },
    });
    return deleted;
  });
}

export async function upsertOrganization(
  input: OrganizationUpsertInput,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.organization.upsert({
      where: { slug: input.slug },
      create: {
        ...(input.id ? { id: input.id } : {}),
        slug: input.slug,
        name: input.name,
        shortName: input.shortName,
        type: input.type,
        website: input.website,
        portalUrl: input.portalUrl ?? null,
        headquarters: input.headquarters ?? null,
        contactInfo: input.contactInfo ?? null,
        logoUrl: input.logoUrl ?? null,
        isActive: input.isActive ?? true,
        verificationStatus: input.verificationStatus ?? "ILLUSTRATIVE_DEMO",
        sourceMetadata: input.sourceMetadata ?? null,
        state: input.state ?? null,
        description: input.description,
      },
      update: {
        name: input.name,
        shortName: input.shortName,
        type: input.type,
        website: input.website,
        portalUrl: input.portalUrl ?? undefined,
        headquarters: input.headquarters ?? undefined,
        contactInfo: input.contactInfo ?? undefined,
        logoUrl: input.logoUrl ?? undefined,
        isActive: input.isActive ?? undefined,
        verificationStatus: input.verificationStatus ?? undefined,
        sourceMetadata: input.sourceMetadata ?? undefined,
        state: input.state ?? undefined,
        description: input.description,
      },
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}
