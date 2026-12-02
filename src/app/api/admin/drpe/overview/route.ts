import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient } from "@/lib/db/prisma";
import { getDrpeSystemSettings } from "@/lib/db/repositories";

export async function GET() {
  try {
    await requireAdmin();
    const prisma = getPrismaClient();

    const [
      totalOrganisations,
      totalExaminations,
      totalRecruitments,
      totalProfiles,
      publishedProfiles,
      draftProfiles,
      pendingReviewProfiles,
      correctionProfiles,
      totalImports,
      failedImports,
      recentImports,
      recentAuditLogs,
      recentlyUpdatedProfiles,
      settings,
      totalPosts,
      pendingResearch,
      conflictingInfo,
      staleInfo,
      recentProvenanceChanges,
    ] = await Promise.all([
      prisma.organization.count({ where: { isArchived: false } }),
      prisma.examination.count({ where: { isArchived: false } }),
      prisma.recruitment.count(),
      prisma.recruitmentProfileConfiguration.count(),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "PUBLISHED" } }),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "DRAFT" } }),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "PENDING_REVIEW" } }),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "CORRECTION_REQUIRED" } }),
      prisma.importJob.count(),
      prisma.importJob.count({ where: { status: "FAILED" } }),
      prisma.importJob.findMany({ orderBy: { startedAt: "desc" }, take: 15 }),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.recruitmentProfileConfiguration.findMany({
        orderBy: { updatedAt: "desc" },
        take: 8,
        select: {
          id: true,
          recruitmentId: true,
          workflowStatus: true,
          updatedAt: true,
          recruitment: { select: { title: true, slug: true, year: true } },
        },
      }),
      getDrpeSystemSettings(),
      prisma.recruitmentPost.count(),
      prisma.researchBacklogItem.count({ where: { status: "PENDING_RESEARCH" } }),
      prisma.fieldProvenance.count({ where: { isConflict: true } }),
      prisma.fieldProvenance.count({ where: { freshnessStatus: { in: ["STALE", "REVIEW_DUE"] } } }),
      prisma.fieldProvenanceHistory.findMany({ orderBy: { changedAt: "desc" }, take: 8 }),
    ]);

    return NextResponse.json({
      metrics: {
        totalOrganisations,
        totalExaminations,
        totalRecruitments,
        totalPosts,
        totalProfiles,
        pendingResearch,
        conflictingInfo,
        staleInfo,
        publishedProfiles,
        draftProfiles,
        pendingReviewProfiles,
        correctionProfiles,
        totalImports,
        failedImports,
      },
      recentImports,
      recentAuditLogs,
      recentProvenanceChanges,
      recentlyUpdatedProfiles,
      settings,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load DRPE admin overview.");
  }
}
