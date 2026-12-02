import {
  ImportFilePersistenceStatus,
  ImportFileValidationStatus,
  ImportJobStatus,
  ImportOperationType,
  ImportType,
  Prisma,
  WorkflowVerificationStatus,
} from "@prisma/client";
import { getPrismaClient } from "../prisma";
import { mapPrismaError } from "../errors";

export interface CreateImportJobInput {
  importType: ImportType;
  operationType: ImportOperationType;
  organizationId?: string | null;
  examinationId?: string | null;
  recruitmentId?: string | null;
  initiatedBy: string;
  schemaVersion: string;
  totalFiles?: number;
}

export interface RecordImportFileInput {
  importJobId: string;
  originalFilename: string;
  fileFormat: string;
  fileChecksum: string;
  targetSection: string;
  targetRecruitmentId?: string | null;
  schemaVersion: string;
  validationStatus?: ImportFileValidationStatus;
  persistenceStatus?: ImportFilePersistenceStatus;
  errorDetails?: Prisma.InputJsonValue;
  warningDetails?: Prisma.InputJsonValue;
  storagePath?: string | null;
}

export interface RecordVerificationInput {
  entityType: string;
  entityId: string;
  verificationStatus: WorkflowVerificationStatus;
  sourceUrl: string;
  sourceTitle: string;
  clauseReference?: string | null;
  publicationDate?: Date | null;
  verifiedBy: string;
  notes?: string | null;
  previousStatus?: WorkflowVerificationStatus | null;
  currentStatus: WorkflowVerificationStatus;
}

export async function createImportJob(
  input: CreateImportJobInput,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.importJob.create({
      data: {
        importType: input.importType,
        operationType: input.operationType,
        organizationId: input.organizationId ?? null,
        examinationId: input.examinationId ?? null,
        recruitmentId: input.recruitmentId ?? null,
        initiatedBy: input.initiatedBy,
        schemaVersion: input.schemaVersion,
        totalFiles: input.totalFiles ?? 0,
        status: "PENDING",
      },
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function recordImportFile(
  input: RecordImportFileInput,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.importFile.create({
      data: {
        importJobId: input.importJobId,
        originalFilename: input.originalFilename,
        fileFormat: input.fileFormat,
        fileChecksum: input.fileChecksum,
        targetSection: input.targetSection,
        targetRecruitmentId: input.targetRecruitmentId ?? null,
        schemaVersion: input.schemaVersion,
        validationStatus: input.validationStatus ?? "PENDING",
        persistenceStatus: input.persistenceStatus ?? "PENDING",
        errorDetails: input.errorDetails,
        warningDetails: input.warningDetails,
        storagePath: input.storagePath ?? null,
      },
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function updateImportJobStatus(
  id: string,
  update: {
    status: ImportJobStatus;
    createdCount?: number;
    updatedCount?: number;
    unchangedCount?: number;
    duplicateCount?: number;
    invalidCount?: number;
    warningCount?: number;
    completedAt?: Date | null;
    errorSummary?: string | null;
  },
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.importJob.update({
      where: { id },
      data: update,
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function recordVerificationAction(
  input: RecordVerificationInput,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? getPrismaClient();
  try {
    return await db.verificationRecord.create({
      data: {
        entityType: input.entityType,
        entityId: input.entityId,
        verificationStatus: input.verificationStatus,
        sourceUrl: input.sourceUrl,
        sourceTitle: input.sourceTitle,
        clauseReference: input.clauseReference ?? null,
        publicationDate: input.publicationDate ?? null,
        verifiedBy: input.verifiedBy,
        notes: input.notes ?? null,
        previousStatus: input.previousStatus ?? null,
        currentStatus: input.currentStatus,
      },
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function listVerificationHistory(entityType: string, entityId: string) {
  const db = getPrismaClient();
  return db.verificationRecord.findMany({
    where: { entityType, entityId },
    orderBy: { createdAt: "desc" },
  });
}
