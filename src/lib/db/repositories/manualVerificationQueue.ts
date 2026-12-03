import { ProvenanceVerificationStatus } from "@prisma/client";
import { getPrismaClient, withDatabaseTransaction } from "../prisma";
import { DatabaseError, mapPrismaError } from "../errors";
import type { ActorContext } from "./organizations";

export type ManualQueueWorkflowStatus =
  | "PENDING_MANUAL_RESEARCH"
  | "SUBMITTED_FOR_REVIEW"
  | "APPROVED"
  | "REJECTED";

export function toManualQueueStatus(status: ProvenanceVerificationStatus): ManualQueueWorkflowStatus {
  switch (status) {
    case "PENDING_VERIFICATION":
      return "SUBMITTED_FOR_REVIEW";
    case "VERIFIED":
    case "PUBLISHED":
      return "APPROVED";
    case "CORRECTION_REQUIRED":
      return "REJECTED";
    default:
      return "PENDING_MANUAL_RESEARCH";
  }
}

export interface ManualSubmissionPayload {
  submittedValue: string;
  sourceUrl: string;
  documentReference: string;
  publicationDate?: string;
  verificationNotes: string;
  submittedBy: string;
  submittedAt: string;
  reviewDecision?: "APPROVED" | "REJECTED";
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

export function parseManualSubmission(notes: string | null): ManualSubmissionPayload | null {
  if (!notes) return null;
  try {
    const parsed = JSON.parse(notes);
    if (parsed && typeof parsed === "object" && typeof parsed.submittedValue === "string") {
      return parsed as ManualSubmissionPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export async function listManualVerificationQueue(filters?: {
  status?: ManualQueueWorkflowStatus | "ALL";
  organizationId?: string;
  recruitmentId?: string;
  q?: string;
}) {
  const prisma = getPrismaClient();
  const [items, recs, posts] = await Promise.all([
    prisma.researchBacklogItem.findMany({
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    }),
    prisma.recruitment.findMany({
      include: {
        examination: { include: { organization: true } },
        sources: { orderBy: { lastVerifiedDate: "desc" }, take: 1 },
      },
    }),
    prisma.recruitmentPost.findMany({
      select: { id: true, postName: true, slug: true },
    }),
  ]);

  const recMap = new Map(recs.map((r) => [r.id, r]));
  const postMap = new Map(posts.map((p) => [p.id, p]));

  return items
    .map((item) => {
      const rec = recMap.get(item.recruitmentId);
      const post = item.postId ? postMap.get(item.postId) : undefined;
      const queueStatus = toManualQueueStatus(item.status);
      const submission = parseManualSubmission(item.resolutionNotes);
      return {
        id: item.id,
        recruitmentId: item.recruitmentId,
        recruitmentSlug: rec?.slug ?? item.recruitmentId,
        recruitmentTitle: rec?.title ?? item.recruitmentId,
        organizationId: rec?.examination.organizationId ?? null,
        organizationShortName: rec?.examination.organization.shortName ?? "",
        examinationId: rec?.examinationId ?? null,
        examinationName: rec?.examination.shortName ?? "",
        postId: item.postId,
        postName: post?.postName ?? null,
        informationCategory: item.informationCategory,
        missingField: item.missingField,
        reason: item.reason,
        officialSourceUrl: item.officialSourceUrl ?? rec?.sources[0]?.url ?? null,
        dbStatus: item.status,
        queueStatus,
        submission,
        lastResearchDate: item.lastResearchDate,
        updatedAt: item.updatedAt,
      };
    })
    .filter((row) => {
      if (filters?.status && filters.status !== "ALL" && row.queueStatus !== filters.status) {
        return false;
      }
      if (filters?.organizationId && row.organizationId !== filters.organizationId) {
        return false;
      }
      if (filters?.recruitmentId && row.recruitmentId !== filters.recruitmentId) {
        return false;
      }
      if (filters?.q) {
        const q = filters.q.toLowerCase();
        const hay = `${row.organizationShortName} ${row.recruitmentTitle} ${row.postName ?? ""} ${row.missingField} ${row.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
}

export async function getBacklogScope(backlogId: string) {
  const prisma = getPrismaClient();
  const item = await prisma.researchBacklogItem.findUnique({ where: { id: backlogId } });
  if (!item) return null;
  const rec = await prisma.recruitment.findUnique({
    where: { id: item.recruitmentId },
    include: { examination: { select: { id: true, organizationId: true } } },
  });
  return {
    item,
    organizationId: rec?.examination.organizationId ?? null,
    examinationId: rec?.examinationId ?? null,
  };
}

export async function submitManualVerification(
  params: {
    backlogId: string;
    submittedValue: string;
    sourceUrl: string;
    documentReference: string;
    publicationDate?: string;
    verificationNotes: string;
  },
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const existing = await tx.researchBacklogItem.findUnique({
        where: { id: params.backlogId },
      });
      if (!existing) {
        throw new DatabaseError("DB_NOT_FOUND", `Backlog item "${params.backlogId}" not found.`);
      }
      if (existing.status === "VERIFIED" || existing.status === "PUBLISHED") {
        throw new DatabaseError(
          "DB_UNSAFE_TARGET",
          "Already verified backlog items cannot be overwritten via manual submission.",
          409
        );
      }
      if (existing.status === "PENDING_VERIFICATION") {
        throw new DatabaseError(
          "DB_UNSAFE_TARGET",
          "Duplicate submission rejected: item is already submitted for review.",
          409
        );
      }

      const payload: ManualSubmissionPayload = {
        submittedValue: params.submittedValue.trim(),
        sourceUrl: params.sourceUrl.trim(),
        documentReference: params.documentReference.trim(),
        publicationDate: params.publicationDate?.trim() || undefined,
        verificationNotes: params.verificationNotes.trim(),
        submittedBy: actor.actorId,
        submittedAt: new Date().toISOString(),
      };

      const updated = await tx.researchBacklogItem.update({
        where: { id: params.backlogId },
        data: {
          status: "PENDING_VERIFICATION",
          officialSourceUrl: payload.sourceUrl,
          lastResearchDate: new Date(),
          resolutionNotes: JSON.stringify(payload),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: "MANUAL_VERIFICATION_SUBMITTED",
          entityType: "ResearchBacklogItem",
          entityId: updated.id,
          detail: `Submitted manual value "${payload.submittedValue}" for ${updated.missingField} (${payload.documentReference}).`,
        },
      });

      return updated;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function reviewManualVerification(
  params: {
    backlogId: string;
    decision: "APPROVE" | "REJECT";
    reviewNotes: string;
  },
  actor: ActorContext
) {
  try {
    return await withDatabaseTransaction(async (tx) => {
      const existing = await tx.researchBacklogItem.findUnique({
        where: { id: params.backlogId },
      });
      if (!existing) {
        throw new DatabaseError("DB_NOT_FOUND", `Backlog item "${params.backlogId}" not found.`);
      }
      if (existing.status !== "PENDING_VERIFICATION") {
        throw new DatabaseError(
          "DB_UNSAFE_TARGET",
          "Only items in SUBMITTED_FOR_REVIEW state can be approved or rejected.",
          409
        );
      }

      const submission = parseManualSubmission(existing.resolutionNotes);
      if (!submission) {
        throw new DatabaseError(
          "DB_UNSAFE_TARGET",
          "Missing structured manual submission payload.",
          400
        );
      }

      const now = new Date();
      if (params.decision === "REJECT") {
        const rejectedPayload: ManualSubmissionPayload = {
          ...submission,
          reviewDecision: "REJECTED",
          reviewedBy: actor.actorId,
          reviewedAt: now.toISOString(),
          reviewNotes: params.reviewNotes.trim(),
        };
        const updated = await tx.researchBacklogItem.update({
          where: { id: params.backlogId },
          data: {
            status: "CORRECTION_REQUIRED",
            lastResearchDate: now,
            resolutionNotes: JSON.stringify(rejectedPayload),
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.actorId,
            actorRole: actor.actorRole,
            action: "MANUAL_VERIFICATION_REJECTED",
            entityType: "ResearchBacklogItem",
            entityId: updated.id,
            detail: `Rejected manual submission for ${updated.missingField}: ${params.reviewNotes.trim()}`,
          },
        });
        return updated;
      }

      // APPROVE path: ensure OfficialSource exists, update FieldProvenance + FieldProvenanceHistory
      let source = await tx.officialSource.findFirst({
        where: { recruitmentId: existing.recruitmentId, url: submission.sourceUrl },
      });
      if (!source) {
        source = await tx.officialSource.create({
          data: {
            recruitmentId: existing.recruitmentId,
            postId: existing.postId,
            title: submission.documentReference,
            sourceType: "Manual Verified Official Document",
            classification: "OFFICIAL_NOTIFICATION",
            url: submission.sourceUrl,
            publicationDate: submission.publicationDate
              ? new Date(submission.publicationDate)
              : now,
            accessDate: now,
            lastCheckedAt: now,
            lastSuccessfulCheckAt: now,
            lastVerifiedDate: now,
            status: "VERIFIED",
          },
        });
      }

      const entityType = existing.postId ? "POST" : "RECRUITMENT";
      const entityId = existing.postId ?? existing.recruitmentId;
      const existingProv = await tx.fieldProvenance.findFirst({
        where: {
          entityType,
          entityId,
          fieldIdentifier: existing.missingField,
        },
      });

      if (existingProv) {
        await tx.fieldProvenanceHistory.create({
          data: {
            provenanceId: existingProv.id,
            previousValue: existingProv.currentValue,
            newValue: submission.submittedValue,
            sourceId: source.id,
            corrigendumRef: submission.documentReference,
            reasonForChange: `Approved manual verification: ${params.reviewNotes.trim() || submission.verificationNotes}`,
            changedBy: actor.actorId,
          },
        });
        await tx.fieldProvenance.update({
          where: { id: existingProv.id },
          data: {
            currentValue: submission.submittedValue,
            supersededValue: existingProv.currentValue,
            sourceId: source.id,
            corrigendumRef: submission.documentReference,
            verificationStatus: "VERIFIED",
            freshnessStatus: "CURRENT",
            verifiedBy: actor.actorId,
            verifiedAt: now,
            lastCheckedAt: now,
          },
        });
      } else {
        const createdProv = await tx.fieldProvenance.create({
          data: {
            entityType,
            entityId,
            recruitmentId: existing.recruitmentId,
            postId: existing.postId,
            fieldIdentifier: existing.missingField,
            informationCategory: existing.informationCategory,
            currentValue: submission.submittedValue,
            sourceId: source.id,
            corrigendumRef: submission.documentReference,
            verificationStatus: "VERIFIED",
            freshnessStatus: "CURRENT",
            verifiedBy: actor.actorId,
            verifiedAt: now,
            lastCheckedAt: now,
          },
        });
        await tx.fieldProvenanceHistory.create({
          data: {
            provenanceId: createdProv.id,
            previousValue: null,
            newValue: submission.submittedValue,
            sourceId: source.id,
            corrigendumRef: submission.documentReference,
            reasonForChange: `Approved manual verification: ${params.reviewNotes.trim() || submission.verificationNotes}`,
            changedBy: actor.actorId,
          },
        });
      }

      const approvedPayload: ManualSubmissionPayload = {
        ...submission,
        reviewDecision: "APPROVED",
        reviewedBy: actor.actorId,
        reviewedAt: now.toISOString(),
        reviewNotes: params.reviewNotes.trim(),
      };

      // Claim transition atomically to guard against concurrent approvals
      const claimed = await tx.researchBacklogItem.updateMany({
        where: { id: params.backlogId, status: "PENDING_VERIFICATION" },
        data: { status: "VERIFIED", lastResearchDate: now },
      });
      if (claimed.count === 0) {
        throw new DatabaseError(
          "DB_UNSAFE_TARGET",
          "Concurrent approval rejected: item was already reviewed.",
          409
        );
      }

      const updated = await tx.researchBacklogItem.update({
        where: { id: params.backlogId },
        data: {
          status: "VERIFIED",
          lastResearchDate: now,
          resolutionNotes: JSON.stringify(approvedPayload),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.actorId,
          actorRole: actor.actorRole,
          action: "MANUAL_VERIFICATION_APPROVED",
          entityType: "ResearchBacklogItem",
          entityId: updated.id,
          detail: `Approved manual verification for ${updated.missingField}: "${submission.submittedValue}" (${submission.documentReference}).`,
        },
      });

      return updated;
    });
  } catch (err) {
    throw mapPrismaError(err);
  }
}
