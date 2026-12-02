import { EducationLevel, RecruitmentStatus, VerificationStatus } from "@prisma/client";
import { getPrismaClient, withDatabaseTransaction } from "../prisma";
import { DatabaseError, mapPrismaError } from "../errors";
import { ActorContext } from "./organizations";
import { recordFieldProvenance } from "./sourceProvenance";

export async function getAdminRecruitmentWorkspace(idOrSlug: string) {
  const prisma = getPrismaClient();
  const rec = await prisma.recruitment.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: {
      examination: { include: { organization: true } },
      posts: {
        include: {
          salary: true,
          vacancy: true,
          eligibility: true,
          cutoffs: { orderBy: [{ year: "desc" }, { stage: "asc" }] },
        },
        orderBy: { postName: "asc" },
      },
      dates: { orderBy: { date: "asc" } },
      stages: { orderBy: { order: "asc" } },
      vacancies: { orderBy: { postName: "asc" } },
      eligibilityRules: { orderBy: { version: "desc" } },
      cutoffs: { orderBy: [{ year: "desc" }, { stage: "asc" }] },
      sources: { orderBy: { lastVerifiedDate: "desc" } },
      syllabi: {
        include: {
          subjects: {
            orderBy: { order: "asc" },
            include: { topics: { orderBy: { unit: "asc" } } },
          },
        },
        orderBy: [{ effectiveYear: "desc" }, { createdAt: "desc" }],
      },
      profileConfig: {
        include: {
          versions: { orderBy: { versionNumber: "desc" }, take: 10 },
        },
      },
    },
  });
  if (!rec) return null;

  const [backlogItems, provenance] = await Promise.all([
    prisma.researchBacklogItem.findMany({
      where: { recruitmentId: rec.id },
      orderBy: [{ status: "asc" }, { informationCategory: "asc" }],
    }),
    prisma.fieldProvenance.findMany({
      where: { recruitmentId: rec.id },
      include: {
        source: { select: { id: true, title: true, url: true, classification: true } },
        history: { orderBy: { changedAt: "desc" }, take: 5 },
      },
      orderBy: [{ isConflict: "desc" }, { updatedAt: "desc" }],
    }),
  ]);

  return { recruitment: rec, backlogItems, provenance };
}

export async function updateRecruitmentOverview(
  recruitmentId: string,
  data: {
    title?: string;
    advtNumber?: string;
    department?: string;
    state?: string;
    status?: RecruitmentStatus;
    totalVacancies?: number;
    payLevel?: string;
    basicPay?: number;
    estimatedGross?: number;
    estimatedInHand?: number;
    applicationFeeGen?: number;
    applicationFeeRes?: number;
    examDateText?: string;
    summary?: string;
    notificationDate?: Date;
    applicationStart?: Date;
    applicationEnd?: Date;
    verificationStatus?: VerificationStatus;
  },
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const updated = await tx.recruitment.update({
        where: { id: recruitmentId },
        data,
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: "RECRUITMENT_OVERVIEW_UPDATED",
          entityType: "Recruitment",
          entityId: updated.id,
          detail: `Updated recruitment overview for "${updated.title}".`,
        },
      });
      return updated;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export interface UpsertPostInput {
  id?: string;
  recruitmentId: string;
  slug: string;
  postName: string;
  department: string;
  ministry: string;
  postingLocations: string;
  responsibilities: string;
  promotionHierarchy: string[];
  salary: {
    payLevel: string;
    basicPay: number;
    allowances: string;
    deductions: string;
    grossSalaryEstimate: number;
    inHandSalaryEstimate: number;
    isEstimate: boolean;
    source: string;
    verificationStatus: VerificationStatus;
  };
  vacancy: {
    ur: number | null;
    obc: number | null;
    ews: number | null;
    sc: number | null;
    st: number | null;
    pwbd: number | null;
    total: number | null;
    source: string;
    verificationStatus: VerificationStatus;
  };
  eligibility: {
    version: string;
    minAge: number;
    maxAge: number;
    ageReferenceDate: Date;
    qualification: string;
    requiredEducation: EducationLevel;
    physicalStandards?: string | null;
    postSpecificNotes: string[];
    source: string;
    verificationStatus: VerificationStatus;
  };
}

export async function upsertRecruitmentPostWithDetails(
  input: UpsertPostInput,
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const rec = await tx.recruitment.findUnique({ where: { id: input.recruitmentId } });
      if (!rec) {
        throw new DatabaseError("DB_NOT_FOUND", `Recruitment "${input.recruitmentId}" not found.`);
      }

      const existing = input.id
        ? await tx.recruitmentPost.findUnique({ where: { id: input.id } })
        : await tx.recruitmentPost.findUnique({
            where: { recruitmentId_slug: { recruitmentId: input.recruitmentId, slug: input.slug } },
          });

      const post = existing
        ? await tx.recruitmentPost.update({
            where: { id: existing.id },
            data: {
              postName: input.postName,
              department: input.department,
              ministry: input.ministry,
              postingLocations: input.postingLocations,
              responsibilities: input.responsibilities,
              promotionHierarchy: input.promotionHierarchy,
            },
          })
        : await tx.recruitmentPost.create({
            data: {
              id: input.id ?? `post-${input.recruitmentId.replace(/^rec-/, "")}-${input.slug}`,
              recruitmentId: input.recruitmentId,
              slug: input.slug,
              postName: input.postName,
              department: input.department,
              ministry: input.ministry,
              postingLocations: input.postingLocations,
              responsibilities: input.responsibilities,
              promotionHierarchy: input.promotionHierarchy,
            },
          });

      await tx.postSalary.upsert({
        where: { postId: post.id },
        update: input.salary,
        create: { postId: post.id, ...input.salary },
      });

      await tx.postVacancy.upsert({
        where: { postId: post.id },
        update: input.vacancy,
        create: { postId: post.id, ...input.vacancy },
      });

      await tx.postEligibilityRule.upsert({
        where: { postId: post.id },
        update: input.eligibility,
        create: { postId: post.id, ...input.eligibility },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: existing ? "RECRUITMENT_POST_UPDATED" : "RECRUITMENT_POST_CREATED",
          entityType: "RecruitmentPost",
          entityId: post.id,
          detail: `${existing ? "Updated" : "Created"} post "${post.postName}" in ${input.recruitmentId}.`,
        },
      });

      return tx.recruitmentPost.findUnique({
        where: { id: post.id },
        include: { salary: true, vacancy: true, eligibility: true, cutoffs: true },
      });
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function upsertRecruitmentSyllabus(
  params: {
    id?: string;
    examinationId: string;
    recruitmentId: string;
    version: string;
    title: string;
    changeNote?: string;
    effectiveYear?: number;
    isHistorical?: boolean;
    sourceUrl?: string;
    verificationStatus?: VerificationStatus;
    subjects: Array<{
      name: string;
      order: number;
      topics: Array<{ unit: string; topic: string; subtopics: string[] }>;
    }>;
  },
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      if (params.id) {
        await tx.syllabusSubject.deleteMany({ where: { syllabusId: params.id } });
        const updated = await tx.syllabus.update({
          where: { id: params.id },
          data: {
            version: params.version,
            title: params.title,
            changeNote: params.changeNote ?? null,
            effectiveYear: params.effectiveYear ?? null,
            isHistorical: params.isHistorical ?? false,
            sourceUrl: params.sourceUrl ?? null,
            verificationStatus: params.verificationStatus ?? "VERIFIED",
            subjects: {
              create: params.subjects.map((sub) => ({
                name: sub.name,
                order: sub.order,
                topics: {
                  create: sub.topics.map((t) => ({
                    unit: t.unit,
                    topic: t.topic,
                    subtopics: t.subtopics,
                  })),
                },
              })),
            },
          },
          include: { subjects: { include: { topics: true } } },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.actorId,
            actorRole: actor.actorRole,
            action: "SYLLABUS_UPDATED",
            entityType: "Syllabus",
            entityId: updated.id,
            detail: `Updated syllabus "${updated.title}" (v${updated.version}).`,
          },
        });
        return updated;
      }

      const created = await tx.syllabus.create({
        data: {
          examinationId: params.examinationId,
          recruitmentId: params.recruitmentId,
          version: params.version,
          title: params.title,
          changeNote: params.changeNote ?? null,
          effectiveYear: params.effectiveYear ?? null,
          isHistorical: params.isHistorical ?? false,
          sourceUrl: params.sourceUrl ?? null,
          verificationStatus: params.verificationStatus ?? "VERIFIED",
          subjects: {
            create: params.subjects.map((sub) => ({
              name: sub.name,
              order: sub.order,
              topics: {
                create: sub.topics.map((t) => ({
                  unit: t.unit,
                  topic: t.topic,
                  subtopics: t.subtopics,
                })),
              },
            })),
          },
        },
        include: { subjects: { include: { topics: true } } },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: "SYLLABUS_CREATED",
          entityType: "Syllabus",
          entityId: created.id,
          detail: `Created syllabus "${created.title}" (v${created.version}) for ${params.recruitmentId}.`,
        },
      });
      return created;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function recordRecruitmentCorrigendum(
  params: {
    recruitmentId: string;
    postId?: string;
    fieldIdentifier: string;
    informationCategory: string;
    newValue: string;
    sourceId: string;
    corrigendumRef: string;
    reasonForChange: string;
    effectiveDate?: Date;
  },
  actor: ActorContext
) {
  const provenance = await recordFieldProvenance(
    {
      entityType: params.postId ? "POST" : "RECRUITMENT",
      entityId: params.postId ?? params.recruitmentId,
      recruitmentId: params.recruitmentId,
      postId: params.postId ?? null,
      fieldIdentifier: params.fieldIdentifier,
      informationCategory: params.informationCategory,
      currentValue: params.newValue,
      sourceId: params.sourceId,
      corrigendumRef: params.corrigendumRef,
      reasonForChange: params.reasonForChange,
      effectiveDate: params.effectiveDate ?? new Date(),
      verificationStatus: "PENDING_VERIFICATION",
    },
    actor
  );

  const prisma = getPrismaClient();
  await prisma.auditLog.create({
    data: {
      actorId: actor.actorId,
      actorRole: actor.actorRole,
      action: "CORRIGENDUM_RECORDED",
      entityType: "FieldProvenance",
      entityId: provenance.id,
      detail: `Recorded corrigendum "${params.corrigendumRef}" on ${params.fieldIdentifier}: "${params.newValue}".`,
    },
  });

  return provenance;
}
