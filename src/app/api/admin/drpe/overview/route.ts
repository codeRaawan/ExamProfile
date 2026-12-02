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
      settings,
    ] = await Promise.all([
      prisma.recruitment.count(),
      prisma.recruitmentProfileConfiguration.count(),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "PUBLISHED" } }),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "DRAFT" } }),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "PENDING_REVIEW" } }),
      prisma.recruitmentProfileConfiguration.count({ where: { workflowStatus: "CORRECTION_REQUIRED" } }),
      prisma.importJob.count(),
      prisma.importJob.count({ where: { status: "FAILED" } }),
      prisma.importJob.findMany({ orderBy: { startedAt: "desc" }, take: 15 }),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
      getDrpeSystemSettings(),
    ]);

    return NextResponse.json({
      metrics: {
        totalRecruitments,
        totalProfiles,
        publishedProfiles,
        draftProfiles,
        pendingReviewProfiles,
        correctionProfiles,
        totalImports,
        failedImports,
      },
      recentImports,
      recentAuditLogs,
      settings,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load DRPE admin overview.");
  }
}
