import {
  NotificationType,
  Prisma,
  PublicationStatus,
  RecruitmentStatus,
  VerificationStatus,
} from "@prisma/client";
import { getPrismaClient } from "../prisma";
import { mapPrismaError } from "../errors";

export interface RecruitmentNotificationInput {
  recruitmentId: string;
  title: string;
  notificationNumber: string;
  notificationType?: NotificationType;
  publicationDate: Date;
  description: string;
  officialSourceUrl: string;
  documentUrl?: string | null;
  verificationStatus?: VerificationStatus;
  publicationStatus?: PublicationStatus;
}

export async function listRecruitments(filters?: {
  examinationId?: string;
  status?: RecruitmentStatus;
  year?: number;
}) {
  const db = getPrismaClient();
  return db.recruitment.findMany({
    where: {
      ...(filters?.examinationId ? { examinationId: filters.examinationId } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.year ? { year: filters.year } : {}),
    },
    orderBy: [{ year: "desc" }, { notificationDate: "desc" }],
    include: {
      examination: {
        include: { organization: true },
      },
      _count: {
        select: { posts: true, notifications: true, vacancies: true },
      },
    },
  });
}

export async function findRecruitmentBySlug(slug: string) {
  const db = getPrismaClient();
  return db.recruitment.findUnique({
    where: { slug },
    include: {
      examination: { include: { organization: true } },
      notifications: { orderBy: { publicationDate: "desc" } },
      posts: {
        include: {
          salary: true,
          vacancy: true,
          eligibility: true,
        },
      },
      vacancies: true,
      eligibilityRules: true,
      stages: { orderBy: { order: "asc" } },
      dates: { orderBy: { date: "asc" } },
      cutoffs: true,
      sources: true,
      profileConfig: {
        select: {
          workflowStatus: true,
          publishedConfig: true,
        },
      },
    },
  });
}

export async function findRecruitmentPosts(recruitmentId: string) {
  const db = getPrismaClient();
  return db.recruitmentPost.findMany({
    where: { recruitmentId },
    orderBy: { postName: "asc" },
    include: {
      salary: true,
      vacancy: true,
      eligibility: true,
      cutoffs: true,
    },
  });
}

export async function listNotificationsByRecruitment(recruitmentId: string) {
  const db = getPrismaClient();
  return db.recruitmentNotification.findMany({
    where: { recruitmentId },
    orderBy: { publicationDate: "desc" },
  });
}

export async function createNotification(
  input: RecruitmentNotificationInput,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.recruitmentNotification.create({
      data: {
        recruitmentId: input.recruitmentId,
        title: input.title,
        notificationNumber: input.notificationNumber,
        notificationType: input.notificationType ?? "ORIGINAL",
        publicationDate: input.publicationDate,
        description: input.description,
        officialSourceUrl: input.officialSourceUrl,
        documentUrl: input.documentUrl ?? null,
        verificationStatus: input.verificationStatus ?? "ILLUSTRATIVE_DEMO",
        publicationStatus: input.publicationStatus ?? "PUBLISHED",
      },
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function updateNotification(
  id: string,
  data: Partial<Omit<RecruitmentNotificationInput, "recruitmentId">>,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.recruitmentNotification.update({
      where: { id },
      data,
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}
