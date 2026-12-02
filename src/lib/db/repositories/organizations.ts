import { Prisma, VerificationStatus } from "@prisma/client";
import { getPrismaClient } from "../prisma";
import { mapPrismaError } from "../errors";

export interface OrganizationUpsertInput {
  id?: string;
  slug: string;
  name: string;
  shortName: string;
  type: string;
  website: string;
  portalUrl?: string | null;
  headquarters?: string | null;
  contactInfo?: string | null;
  logoUrl?: string | null;
  isActive?: boolean;
  verificationStatus?: VerificationStatus;
  sourceMetadata?: string | null;
  state?: string | null;
  description: string;
}

export async function listOrganizations(options?: { activeOnly?: boolean }) {
  const db = getPrismaClient();
  return db.organization.findMany({
    where: options?.activeOnly ? { isActive: true } : undefined,
    orderBy: { name: "asc" },
    include: {
      _count: { select: { examinations: true } },
    },
  });
}

export async function findOrganizationBySlug(slug: string) {
  const db = getPrismaClient();
  return db.organization.findUnique({
    where: { slug },
    include: {
      examinations: {
        orderBy: { name: "asc" },
      },
    },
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
