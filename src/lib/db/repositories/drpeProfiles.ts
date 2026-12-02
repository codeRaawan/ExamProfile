import crypto from "crypto";
import { ImportOperationType, Prisma, WorkflowVerificationStatus } from "@prisma/client";
import { getPrismaClient, withDatabaseTransaction } from "../prisma";
import { DatabaseError } from "../errors";
import { DrpeProfileDocument } from "@/features/recruitment-profile/schemas/drpeSchema";
import {
  DrpeValidationLimits,
  validateDrpeDocument,
} from "@/features/recruitment-profile/schemas/drpeValidator";
import { applyDrpeImport, DrpeImportMode } from "@/features/recruitment-profile/lib/importEngine";
import type { ActorContext } from "./organizations";

export async function getDrpeSystemSettings() {
  const prisma = getPrismaClient();
  const existing = await prisma.drpeSystemSettings.findUnique({ where: { id: "default" } });
  if (existing) return existing;

  return prisma.drpeSystemSettings.create({
    data: {
      id: "default",
      defaultSchemaVersion: "1.0.0",
      maxPayloadBytes: 524288,
      maxNestingDepth: 4,
      maxTabs: 20,
      maxSectionsPerTab: 30,
      maxComponentsPerSection: 20,
      maxTableRows: 500,
      allowedComponents: [
        "hero",
        "stat_cards",
        "text",
        "table",
        "data_grid",
        "post_list",
        "accordion",
        "category_breakdown",
        "timeline",
        "notice",
        "document_list",
        "comparison",
        "nested_sections",
      ],
      requireVerificationBeforePublish: false,
    },
  });
}

export async function getDrpeLimits(): Promise<DrpeValidationLimits> {
  const s = await getDrpeSystemSettings();
  return {
    maxPayloadBytes: s.maxPayloadBytes,
    maxNestingDepth: s.maxNestingDepth,
    maxTabs: s.maxTabs,
    maxSectionsPerTab: s.maxSectionsPerTab,
    maxComponentsPerSection: s.maxComponentsPerSection,
    maxTableRows: s.maxTableRows,
  };
}

export async function getDrpeConfigurationByRecruitmentId(recruitmentId: string) {
  const prisma = getPrismaClient();
  return prisma.recruitmentProfileConfiguration.findUnique({
    where: { recruitmentId },
    include: {
      recruitment: {
        include: {
          examination: { include: { organization: true } },
        },
      },
      versions: {
        orderBy: { versionNumber: "desc" },
        take: 25,
      },
    },
  });
}

export async function getPublishedDrpeProfileBySlug(slug: string) {
  const prisma = getPrismaClient();
  const rec = await prisma.recruitment.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      profileConfig: {
        select: {
          publishedConfig: true,
          workflowStatus: true,
          schemaVersion: true,
          updatedAt: true,
        },
      },
    },
  });
  if (!rec?.profileConfig?.publishedConfig) return null;
  return {
    recruitmentId: rec.id,
    slug: rec.slug,
    schemaVersion: rec.profileConfig.schemaVersion,
    workflowStatus: rec.profileConfig.workflowStatus,
    updatedAt: rec.profileConfig.updatedAt,
    document: rec.profileConfig.publishedConfig as unknown as DrpeProfileDocument,
  };
}

export async function saveDrpeDraft(params: {
  recruitmentId: string;
  document: unknown;
  changeSummary: string;
  actor: ActorContext;
  expectedConcurrencyVersion?: number;
}) {
  const limits = await getDrpeLimits();
  const validation = validateDrpeDocument(params.document, limits);
  if (!validation.valid || !validation.parsed) {
    throw new DatabaseError(
      "DB_UNSAFE_TARGET",
      `Invalid DRPE JSON: ${validation.errors[0]?.path ?? "$"} — ${validation.errors[0]?.message ?? "Validation error"}`,
      400
    );
  }

  const doc = validation.parsed;
  if (doc.profile.recruitmentId !== params.recruitmentId) {
    throw new DatabaseError(
      "DB_UNSAFE_TARGET",
      `Payload recruitmentId "${doc.profile.recruitmentId}" does not match target "${params.recruitmentId}".`,
      400
    );
  }

  return withDatabaseTransaction(async (tx) => {
    const rec = await tx.recruitment.findUnique({ where: { id: params.recruitmentId } });
    if (!rec) {
      throw new DatabaseError("DB_RECORD_NOT_FOUND", "Target recruitment cycle not found.", 404);
    }

    const existing = await tx.recruitmentProfileConfiguration.findUnique({
      where: { recruitmentId: params.recruitmentId },
      include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
    });

    if (
      existing &&
      params.expectedConcurrencyVersion !== undefined &&
      existing.concurrencyVersion !== params.expectedConcurrencyVersion
    ) {
      throw new DatabaseError(
        "DB_TRANSACTION_FAILED",
        "Concurrent edit detected: configuration was updated by another session. Reload before saving.",
        409
      );
    }

    const nextVersionNumber = (existing?.versions[0]?.versionNumber ?? 0) + 1;
    const jsonDoc = doc as unknown as Prisma.InputJsonValue;

    const config = existing
      ? await tx.recruitmentProfileConfiguration.update({
          where: { id: existing.id },
          data: {
            schemaVersion: doc.schemaVersion,
            draftConfig: jsonDoc,
            workflowStatus: "DRAFT",
            concurrencyVersion: { increment: 1 },
            updatedBy: params.actor.actorId,
          },
        })
      : await tx.recruitmentProfileConfiguration.create({
          data: {
            recruitmentId: params.recruitmentId,
            schemaVersion: doc.schemaVersion,
            draftConfig: jsonDoc,
            workflowStatus: "DRAFT",
            updatedBy: params.actor.actorId,
          },
        });

    const version = await tx.recruitmentProfileVersion.create({
      data: {
        configurationId: config.id,
        recruitmentId: params.recruitmentId,
        versionNumber: nextVersionNumber,
        schemaVersion: doc.schemaVersion,
        configuration: jsonDoc,
        changeSummary: params.changeSummary,
        publicationStatus: "DRAFT",
        verificationStatus: "DRAFT",
        createdBy: params.actor.actorId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.actor.actorId,
        actorRole: params.actor.actorRole,
        action: existing ? "DRPE_DRAFT_UPDATED" : "DRPE_PROFILE_CREATED",
        entityType: "RecruitmentProfileConfiguration",
        entityId: config.id,
        detail: `Saved DRPE draft v${nextVersionNumber} for ${params.recruitmentId}: ${params.changeSummary}`,
      },
    });

    return { config, version, validation };
  });
}

function mapImportModeToOperation(mode: DrpeImportMode): ImportOperationType {
  switch (mode) {
    case "CREATE":
      return "CREATE";
    case "UPDATE":
      return "UPDATE";
    case "CLONE_AND_IMPORT":
      return "CLONE_AND_IMPORT";
    case "REPLACE_SELECTED_SECTION":
    case "UPDATE_TAB":
      return "REPLACE_SECTION";
    default:
      return "PARTIAL_UPDATE";
  }
}

export async function importDrpeJson(params: {
  recruitmentId: string;
  mode: DrpeImportMode;
  payload: unknown;
  targetTabId?: string;
  targetSectionId?: string;
  confirmDestructive?: boolean;
  filename?: string;
  dryRun?: boolean;
  actor: ActorContext;
}) {
  const prisma = getPrismaClient();
  const existing = await prisma.recruitmentProfileConfiguration.findUnique({
    where: { recruitmentId: params.recruitmentId },
  });

  const existingDoc = existing
    ? (existing.draftConfig as unknown as DrpeProfileDocument)
    : null;

  const applyResult = applyDrpeImport({
    mode: params.mode,
    existingDoc,
    payload: params.payload,
    targetTabId: params.targetTabId,
    targetSectionId: params.targetSectionId,
    confirmDestructive: params.confirmDestructive,
  });

  const rawText = JSON.stringify(params.payload ?? {});
  const checksum = crypto.createHash("sha256").update(rawText).digest("hex");

  if (!applyResult.ok || !applyResult.mergedDocument) {
    if (!params.dryRun) {
      await prisma.importJob.create({
        data: {
          importType: "COMPLETE_PROFILE",
          operationType: mapImportModeToOperation(params.mode),
          recruitmentId: params.recruitmentId,
          initiatedBy: params.actor.actorId,
          status: "FAILED",
          schemaVersion: "1.0.0",
          totalFiles: 1,
          invalidCount: 1,
          completedAt: new Date(),
          errorSummary: applyResult.errors.map((e) => `${e.path}: ${e.message}`).join("; "),
          files: {
            create: {
              originalFilename: params.filename ?? "inline-import.json",
              fileFormat: "json",
              fileChecksum: checksum,
              targetSection: params.targetTabId ?? "COMPLETE_PROFILE",
              targetRecruitmentId: params.recruitmentId,
              schemaVersion: "1.0.0",
              validationStatus: "INVALID",
              persistenceStatus: "FAILED",
              errorDetails: applyResult.errors as unknown as Prisma.InputJsonValue,
            },
          },
        },
      });
    }
    return {
      ok: false,
      dryRun: Boolean(params.dryRun),
      errors: applyResult.errors,
    };
  }

  if (params.dryRun) {
    return {
      ok: true,
      dryRun: true,
      diff: applyResult.diff,
      mergedDocument: applyResult.mergedDocument,
      errors: [],
    };
  }

  const saved = await saveDrpeDraft({
    recruitmentId: params.recruitmentId,
    document: applyResult.mergedDocument,
    changeSummary: `JSON Import (${params.mode})`,
    actor: params.actor,
  });

  const job = await prisma.importJob.create({
    data: {
      importType: "COMPLETE_PROFILE",
      operationType: mapImportModeToOperation(params.mode),
      recruitmentId: params.recruitmentId,
      initiatedBy: params.actor.actorId,
      status: "COMPLETED",
      schemaVersion: applyResult.mergedDocument.schemaVersion,
      totalFiles: 1,
      createdCount: existing ? 0 : 1,
      updatedCount: existing ? 1 : 0,
      completedAt: new Date(),
      files: {
        create: {
          originalFilename: params.filename ?? "inline-import.json",
          fileFormat: "json",
          fileChecksum: checksum,
          targetSection: params.targetTabId ?? "COMPLETE_PROFILE",
          targetRecruitmentId: params.recruitmentId,
          schemaVersion: applyResult.mergedDocument.schemaVersion,
          validationStatus: "VALID",
          persistenceStatus: "PERSISTED",
        },
      },
    },
  });

  return {
    ok: true,
    dryRun: false,
    diff: applyResult.diff,
    config: saved.config,
    version: saved.version,
    importJobId: job.id,
    errors: [],
  };
}

export async function transitionDrpeWorkflow(params: {
  recruitmentId: string;
  action: "submit_review" | "verify" | "publish" | "rollback";
  versionId?: string;
  sourceUrl?: string;
  sourceTitle?: string;
  notes?: string;
  actor: ActorContext;
}) {
  const settings = await getDrpeSystemSettings();
  const limits: DrpeValidationLimits = {
    maxPayloadBytes: settings.maxPayloadBytes,
    maxNestingDepth: settings.maxNestingDepth,
    maxTabs: settings.maxTabs,
    maxSectionsPerTab: settings.maxSectionsPerTab,
    maxComponentsPerSection: settings.maxComponentsPerSection,
    maxTableRows: settings.maxTableRows,
  };

  return withDatabaseTransaction(async (tx) => {
    const config = await tx.recruitmentProfileConfiguration.findUnique({
      where: { recruitmentId: params.recruitmentId },
      include: { versions: { orderBy: { versionNumber: "desc" } } },
    });
    if (!config) {
      throw new DatabaseError("DB_RECORD_NOT_FOUND", "No DRPE configuration exists for this recruitment.", 404);
    }

    const targetVersion = params.versionId
      ? config.versions.find((v) => v.id === params.versionId)
      : config.versions[0];

    if (!targetVersion) {
      throw new DatabaseError("DB_RECORD_NOT_FOUND", "Target profile version not found.", 404);
    }

    if (params.action === "rollback") {
      const restored = await tx.recruitmentProfileConfiguration.update({
        where: { id: config.id },
        data: {
          draftConfig: targetVersion.configuration as Prisma.InputJsonValue,
          publishedConfig: targetVersion.configuration as Prisma.InputJsonValue,
          publishedVersionId: targetVersion.id,
          workflowStatus: "PUBLISHED",
          concurrencyVersion: { increment: 1 },
          updatedBy: params.actor.actorId,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: params.actor.actorId,
          actorRole: params.actor.actorRole,
          action: "DRPE_VERSION_RESTORED",
          entityType: "RecruitmentProfileConfiguration",
          entityId: config.id,
          detail: `Restored DRPE version v${targetVersion.versionNumber} for ${params.recruitmentId}.`,
        },
      });
      return restored;
    }

    if (params.action === "submit_review" || params.action === "verify") {
      const nextStatus: WorkflowVerificationStatus =
        params.action === "submit_review" ? "PENDING_REVIEW" : "VERIFIED";

      const updated = await tx.recruitmentProfileConfiguration.update({
        where: { id: config.id },
        data: { workflowStatus: nextStatus, updatedBy: params.actor.actorId },
      });

      await tx.recruitmentProfileVersion.update({
        where: { id: targetVersion.id },
        data: { verificationStatus: nextStatus },
      });

      await tx.verificationRecord.create({
        data: {
          entityType: "RecruitmentProfileConfiguration",
          entityId: config.id,
          verificationStatus: nextStatus,
          sourceUrl: params.sourceUrl ?? "https://india.gov.in",
          sourceTitle: params.sourceTitle ?? "Recruitment Profile Review",
          verifiedBy: params.actor.actorId,
          notes: params.notes ?? null,
          previousStatus: config.workflowStatus,
          currentStatus: nextStatus,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: params.actor.actorId,
          actorRole: params.actor.actorRole,
          action: params.action === "submit_review" ? "DRPE_SUBMITTED_FOR_REVIEW" : "DRPE_VERIFIED",
          entityType: "RecruitmentProfileConfiguration",
          entityId: config.id,
          detail: `Transitioned DRPE workflow to ${nextStatus} (v${targetVersion.versionNumber}).`,
        },
      });
      return updated;
    }

    // PUBLISH: must validate JSON strictly
    const check = validateDrpeDocument(targetVersion.configuration, limits);
    if (!check.valid || !check.parsed) {
      throw new DatabaseError(
        "DB_UNSAFE_TARGET",
        `Cannot publish invalid DRPE configuration: ${check.errors[0]?.message ?? "Invalid JSON"}`,
        400
      );
    }

    if (settings.requireVerificationBeforePublish && config.workflowStatus !== "VERIFIED") {
      throw new DatabaseError(
        "DB_UNSAFE_TARGET",
        "System settings require verification approval before publishing.",
        409
      );
    }

    const publishedDoc = {
      ...check.parsed,
      profile: { ...check.parsed.profile, status: "PUBLISHED" },
    };

    const updated = await tx.recruitmentProfileConfiguration.update({
      where: { id: config.id },
      data: {
        publishedConfig: publishedDoc as unknown as Prisma.InputJsonValue,
        publishedVersionId: targetVersion.id,
        workflowStatus: "PUBLISHED",
        concurrencyVersion: { increment: 1 },
        updatedBy: params.actor.actorId,
      },
    });

    await tx.recruitmentProfileVersion.update({
      where: { id: targetVersion.id },
      data: {
        publicationStatus: "PUBLISHED",
        publishedBy: params.actor.actorId,
        publishedAt: new Date(),
      },
    });

    await tx.verificationRecord.create({
      data: {
        entityType: "RecruitmentProfileConfiguration",
        entityId: config.id,
        verificationStatus: "PUBLISHED",
        sourceUrl: params.sourceUrl ?? "https://india.gov.in",
        sourceTitle: params.sourceTitle ?? "Published DRPE Version",
        verifiedBy: params.actor.actorId,
        notes: params.notes ?? `Published v${targetVersion.versionNumber}`,
        previousStatus: config.workflowStatus,
        currentStatus: "PUBLISHED",
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.actor.actorId,
        actorRole: params.actor.actorRole,
        action: "DRPE_PUBLISHED",
        entityType: "RecruitmentProfileConfiguration",
        entityId: config.id,
        detail: `Published DRPE v${targetVersion.versionNumber} for ${params.recruitmentId}.`,
      },
    });

    return updated;
  });
}
