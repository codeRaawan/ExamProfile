import {
  FreshnessStatus,
  ProvenanceVerificationStatus,
  SourceClassification,
  VerificationStatus,
} from "@prisma/client";
import { getPrismaClient, withDatabaseTransaction } from "../prisma";
import { DatabaseError, mapPrismaError } from "../errors";
import { ActorContext } from "./organizations";

export const FRESHNESS_INTERVAL_DAYS: Record<string, { reviewDays: number; staleDays: number }> = {
  APPLICATION_DEADLINE: { reviewDays: 7, staleDays: 14 },
  EXAM_DATE: { reviewDays: 7, staleDays: 14 },
  ADMIT_CARD: { reviewDays: 7, staleDays: 14 },
  RESULT: { reviewDays: 7, staleDays: 14 },
  VACANCY: { reviewDays: 30, staleDays: 60 },
  CUTOFF: { reviewDays: 30, staleDays: 60 },
  ELIGIBILITY: { reviewDays: 30, staleDays: 60 },
  SALARY: { reviewDays: 90, staleDays: 180 },
  SYLLABUS: { reviewDays: 90, staleDays: 180 },
  IDENTITY: { reviewDays: 90, staleDays: 180 },
  GENERAL: { reviewDays: 60, staleDays: 120 },
};

/**
 * Computes freshness strictly from factual verification timestamp (`lastVerifiedAt`),
 * never equating recent `accessDate` / `lastCheckedAt` with factual verification.
 */
export function computeFreshnessStatus(params: {
  lastVerifiedAt?: Date | null;
  category?: string;
  verificationStatus?: ProvenanceVerificationStatus | VerificationStatus;
  isUnavailable?: boolean;
  now?: Date;
}): FreshnessStatus {
  if (params.isUnavailable) return "UNAVAILABLE";
  if (params.verificationStatus === "PENDING_RESEARCH") return "PENDING_RESEARCH";
  if (!params.lastVerifiedAt) return "NOT_CHECKED";

  const now = params.now ?? new Date();
  const ageDays = (now.getTime() - params.lastVerifiedAt.getTime()) / (1000 * 60 * 60 * 24);
  const policy = FRESHNESS_INTERVAL_DAYS[params.category ?? "GENERAL"] ?? FRESHNESS_INTERVAL_DAYS.GENERAL;

  if (ageDays >= policy.staleDays) return "STALE";
  if (ageDays >= policy.reviewDays) return "REVIEW_DUE";
  return "CURRENT";
}

export function computeNextReviewDate(category = "GENERAL", from = new Date()): Date {
  const policy = FRESHNESS_INTERVAL_DAYS[category] ?? FRESHNESS_INTERVAL_DAYS.GENERAL;
  return new Date(from.getTime() + policy.reviewDays * 24 * 60 * 60 * 1000);
}

export interface RegisterOfficialSourceInput {
  id?: string;
  recruitmentId: string;
  organizationId?: string | null;
  examinationId?: string | null;
  postId?: string | null;
  title: string;
  sourceOrganization?: string | null;
  sourceType: string;
  classification?: SourceClassification;
  trustLevel?: string;
  url: string;
  publicationDate: Date;
  lastVerifiedDate?: Date;
  status?: VerificationStatus;
  notes?: string | null;
}

export async function registerOfficialSource(input: RegisterOfficialSourceInput, actor: ActorContext) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const rec = await tx.recruitment.findUnique({
        where: { id: input.recruitmentId },
        include: { examination: { select: { id: true, organizationId: true } } },
      });
      if (!rec) {
        throw new DatabaseError("DB_NOT_FOUND", `Recruitment "${input.recruitmentId}" not found.`);
      }

      const verifiedDate = input.lastVerifiedDate ?? new Date();
      const orgId = input.organizationId ?? rec.examination.organizationId;
      const examId = input.examinationId ?? rec.examinationId;
      const freshness = computeFreshnessStatus({
        lastVerifiedAt: input.status === "VERIFIED" ? verifiedDate : null,
        verificationStatus: input.status ?? "UNVERIFIED",
      });

      const created = await tx.officialSource.create({
        data: {
          ...(input.id ? { id: input.id } : {}),
          recruitmentId: input.recruitmentId,
          organizationId: orgId,
          examinationId: examId,
          postId: input.postId ?? null,
          title: input.title,
          sourceOrganization: input.sourceOrganization ?? null,
          sourceType: input.sourceType,
          classification: input.classification ?? "OFFICIAL_RECRUITMENT_PORTAL",
          trustLevel: input.trustLevel ?? "OFFICIAL_PRIMARY",
          url: input.url,
          publicationDate: input.publicationDate,
          accessDate: new Date(),
          lastCheckedAt: new Date(),
          lastSuccessfulCheckAt: new Date(),
          lastVerifiedDate: verifiedDate,
          nextReviewDate: computeNextReviewDate("GENERAL", verifiedDate),
          freshnessStatus: freshness,
          status: input.status ?? "UNVERIFIED",
          notes: input.notes ?? null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: "OFFICIAL_SOURCE_REGISTERED",
          entityType: "OfficialSource",
          entityId: created.id,
          detail: `Registered ${created.classification} "${created.title}" for ${created.recruitmentId}.`,
        },
      });

      return created;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function verifyOfficialSource(
  params: {
    sourceId: string;
    status: VerificationStatus;
    notes?: string;
    freshnessStatus?: FreshnessStatus;
  },
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const existing = await tx.officialSource.findUnique({ where: { id: params.sourceId } });
      if (!existing) {
        throw new DatabaseError("DB_NOT_FOUND", `OfficialSource "${params.sourceId}" not found.`);
      }

      const now = new Date();
      const updated = await tx.officialSource.update({
        where: { id: params.sourceId },
        data: {
          status: params.status,
          lastVerifiedDate: params.status === "VERIFIED" ? now : existing.lastVerifiedDate,
          lastCheckedAt: now,
          nextReviewDate: computeNextReviewDate("GENERAL", now),
          freshnessStatus:
            params.freshnessStatus ??
            (params.status === "VERIFIED" ? "CURRENT" : "PENDING_RESEARCH"),
          notes: params.notes ?? existing.notes,
        },
      });

      await tx.verificationRecord.create({
        data: {
          entityType: "OfficialSource",
          entityId: updated.id,
          verificationStatus: params.status === "VERIFIED" ? "VERIFIED" : "PENDING_REVIEW",
          sourceUrl: updated.url,
          sourceTitle: updated.title,
          publicationDate: updated.publicationDate,
          verifiedBy: actor.actorId,
          notes: params.notes ?? null,
          previousStatus: existing.status === "VERIFIED" ? "VERIFIED" : "PENDING_REVIEW",
          currentStatus: params.status === "VERIFIED" ? "VERIFIED" : "PENDING_REVIEW",
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: "OFFICIAL_SOURCE_VERIFIED",
          entityType: "OfficialSource",
          entityId: updated.id,
          detail: `Transitioned OfficialSource "${updated.title}" to ${params.status}.`,
        },
      });

      return updated;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export interface RecordFieldProvenanceInput {
  entityType: "RECRUITMENT" | "POST" | "STAGE" | "DATE" | "CUTOFF" | "SYLLABUS";
  entityId: string;
  recruitmentId?: string | null;
  postId?: string | null;
  fieldIdentifier: string;
  informationCategory?: string;
  currentValue: string;
  sourceId: string;
  evidenceText?: string | null;
  clauseReference?: string | null;
  effectiveDate?: Date | null;
  corrigendumRef?: string | null;
  reasonForChange?: string | null;
  verificationStatus?: ProvenanceVerificationStatus;
  notes?: string | null;
}

export async function recordFieldProvenance(
  input: RecordFieldProvenanceInput,
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const source = await tx.officialSource.findUnique({ where: { id: input.sourceId } });
      if (!source) {
        throw new DatabaseError("DB_NOT_FOUND", `OfficialSource "${input.sourceId}" not found.`);
      }

      const category = input.informationCategory ?? "GENERAL";
      const now = new Date();
      const targetStatus = input.verificationStatus ?? "PENDING_VERIFICATION";
      const verifiedAt = targetStatus === "VERIFIED" || targetStatus === "PUBLISHED" ? now : null;

      const existingSameSource = await tx.fieldProvenance.findUnique({
        where: {
          entityType_entityId_fieldIdentifier_sourceId: {
            entityType: input.entityType,
            entityId: input.entityId,
            fieldIdentifier: input.fieldIdentifier,
            sourceId: input.sourceId,
          },
        },
      });

      let provenance;
      if (existingSameSource) {
        const valueChanged = existingSameSource.currentValue !== input.currentValue;
        provenance = await tx.fieldProvenance.update({
          where: { id: existingSameSource.id },
          data: {
            currentValue: input.currentValue,
            supersededValue: valueChanged
              ? existingSameSource.currentValue
              : existingSameSource.supersededValue,
            evidenceText: input.evidenceText ?? existingSameSource.evidenceText,
            clauseReference: input.clauseReference ?? existingSameSource.clauseReference,
            effectiveDate: input.effectiveDate ?? existingSameSource.effectiveDate,
            corrigendumRef: input.corrigendumRef ?? existingSameSource.corrigendumRef,
            reasonForChange: input.reasonForChange ?? existingSameSource.reasonForChange,
            verificationStatus: targetStatus,
            freshnessStatus: computeFreshnessStatus({
              lastVerifiedAt: verifiedAt ?? existingSameSource.verifiedAt,
              category,
              verificationStatus: targetStatus,
              now,
            }),
            verifiedBy: verifiedAt ? actor.actorId : existingSameSource.verifiedBy,
            verifiedAt: verifiedAt ?? existingSameSource.verifiedAt,
            lastCheckedAt: now,
            nextReviewDate: computeNextReviewDate(category, now),
            notes: input.notes ?? existingSameSource.notes,
          },
        });

        if (valueChanged) {
          await tx.fieldProvenanceHistory.create({
            data: {
              provenanceId: provenance.id,
              previousValue: existingSameSource.currentValue,
              newValue: input.currentValue,
              sourceId: input.sourceId,
              corrigendumRef: input.corrigendumRef ?? null,
              reasonForChange: input.reasonForChange ?? "Official update / corrigendum",
              effectiveDate: input.effectiveDate ?? now,
              detectionDate: now,
              verificationDate: verifiedAt,
              changedBy: actor.actorId,
            },
          });
        }
      } else {
        provenance = await tx.fieldProvenance.create({
          data: {
            entityType: input.entityType,
            entityId: input.entityId,
            recruitmentId: input.recruitmentId ?? source.recruitmentId,
            postId: input.postId ?? null,
            fieldIdentifier: input.fieldIdentifier,
            informationCategory: category,
            currentValue: input.currentValue,
            sourceId: input.sourceId,
            evidenceText: input.evidenceText ?? null,
            clauseReference: input.clauseReference ?? null,
            effectiveDate: input.effectiveDate ?? null,
            corrigendumRef: input.corrigendumRef ?? null,
            reasonForChange: input.reasonForChange ?? null,
            verificationStatus: targetStatus,
            freshnessStatus: computeFreshnessStatus({
              lastVerifiedAt: verifiedAt,
              category,
              verificationStatus: targetStatus,
              now,
            }),
            verifiedBy: verifiedAt ? actor.actorId : null,
            verifiedAt,
            lastCheckedAt: now,
            nextReviewDate: computeNextReviewDate(category, now),
            notes: input.notes ?? null,
          },
        });

        await tx.fieldProvenanceHistory.create({
          data: {
            provenanceId: provenance.id,
            previousValue: null,
            newValue: input.currentValue,
            sourceId: input.sourceId,
            corrigendumRef: input.corrigendumRef ?? null,
            reasonForChange: input.reasonForChange ?? "Initial provenance recorded",
            effectiveDate: input.effectiveDate ?? source.publicationDate,
            detectionDate: now,
            verificationDate: verifiedAt,
            changedBy: actor.actorId,
          },
        });
      }

      // Conflict detection across multiple sources for the same (entityType, entityId, fieldIdentifier)
      const siblings = await tx.fieldProvenance.findMany({
        where: {
          entityType: input.entityType,
          entityId: input.entityId,
          fieldIdentifier: input.fieldIdentifier,
          verificationStatus: { notIn: ["ARCHIVED", "OUTDATED"] },
        },
      });
      const distinctValues = new Set(siblings.map((s) => s.currentValue.trim()));
      const hasConflict = distinctValues.size > 1;
      if (hasConflict) {
        await tx.fieldProvenance.updateMany({
          where: { id: { in: siblings.map((s) => s.id) } },
          data: { isConflict: true, verificationStatus: "CONFLICTING" },
        });
        provenance = { ...provenance, isConflict: true, verificationStatus: "CONFLICTING" };
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: hasConflict ? "FIELD_PROVENANCE_CONFLICT_DETECTED" : "FIELD_PROVENANCE_RECORDED",
          entityType: "FieldProvenance",
          entityId: provenance.id,
          detail: `${input.entityType}:${input.entityId}.${input.fieldIdentifier} = "${input.currentValue}" (source=${input.sourceId}${hasConflict ? ", CONFLICT" : ""}).`,
        },
      });

      return provenance;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function transitionFieldProvenanceStatus(
  params: {
    provenanceId: string;
    verificationStatus: ProvenanceVerificationStatus;
    notes?: string;
    resolveConflict?: boolean;
  },
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const existing = await tx.fieldProvenance.findUnique({ where: { id: params.provenanceId } });
      if (!existing) {
        throw new DatabaseError("DB_NOT_FOUND", `FieldProvenance "${params.provenanceId}" not found.`);
      }
      const now = new Date();
      const isVerifying =
        params.verificationStatus === "VERIFIED" || params.verificationStatus === "PUBLISHED";
      const updated = await tx.fieldProvenance.update({
        where: { id: params.provenanceId },
        data: {
          verificationStatus: params.verificationStatus,
          isConflict: params.resolveConflict ? false : existing.isConflict,
          verifiedBy: isVerifying ? actor.actorId : existing.verifiedBy,
          verifiedAt: isVerifying ? now : existing.verifiedAt,
          freshnessStatus: computeFreshnessStatus({
            lastVerifiedAt: isVerifying ? now : existing.verifiedAt,
            category: existing.informationCategory,
            verificationStatus: params.verificationStatus,
            now,
          }),
          notes: params.notes ?? existing.notes,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: "FIELD_PROVENANCE_STATUS_UPDATED",
          entityType: "FieldProvenance",
          entityId: updated.id,
          detail: `Updated provenance ${updated.entityType}:${updated.entityId}.${updated.fieldIdentifier} to ${params.verificationStatus}.`,
        },
      });

      return updated;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function listSourceVerificationOverview(allowedOrganizationIds?: string[] | null) {
  const prisma = getPrismaClient();
  const orgFilter =
    allowedOrganizationIds && allowedOrganizationIds.length > 0
      ? { organizationId: { in: allowedOrganizationIds } }
      : {};

  const [sources, provenance, backlog] = await Promise.all([
    prisma.officialSource.findMany({
      where: { isArchived: false, ...orgFilter },
      include: {
        recruitment: {
          select: {
            id: true,
            slug: true,
            title: true,
            examination: { select: { id: true, name: true, organizationId: true } },
          },
        },
        _count: { select: { provenanceEntries: true } },
      },
      orderBy: [{ status: "asc" }, { lastVerifiedDate: "desc" }],
    }),
    prisma.fieldProvenance.findMany({
      where: allowedOrganizationIds
        ? { source: { organizationId: { in: allowedOrganizationIds } } }
        : {},
      include: {
        source: { select: { id: true, title: true, url: true, organizationId: true, classification: true } },
        history: { orderBy: { changedAt: "desc" }, take: 5 },
      },
      orderBy: [{ isConflict: "desc" }, { updatedAt: "desc" }],
      take: 250,
    }),
    prisma.researchBacklogItem.findMany({
      orderBy: [{ status: "asc" }, { recruitmentId: "asc" }],
    }),
  ]);

  const conflicts = provenance.filter((p) => p.isConflict || p.verificationStatus === "CONFLICTING");
  const staleItems = provenance.filter(
    (p) => p.freshnessStatus === "STALE" || p.freshnessStatus === "REVIEW_DUE"
  );

  return { sources, provenance, conflicts, staleItems, backlog };
}
