import { Prisma, RecruitmentCategory, VerificationStatus } from "@prisma/client";
import { getPrismaClient } from "../prisma";
import { mapPrismaError } from "../errors";

export interface ExaminationUpsertInput {
  id?: string;
  slug: string;
  name: string;
  shortName: string;
  category: RecruitmentCategory;
  organizationId: string;
  conductingAuthority?: string | null;
  examUrl?: string | null;
  languageAvailability?: string | null;
  isActive?: boolean;
  verificationStatus?: VerificationStatus;
  description: string;
  frequency: string;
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
      ...(filters?.activeOnly ? { isActive: true } : {}),
    },
    orderBy: { name: "asc" },
    include: {
      organization: { select: { id: true, slug: true, shortName: true, name: true } },
      _count: { select: { recruitments: true } },
    },
  });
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
