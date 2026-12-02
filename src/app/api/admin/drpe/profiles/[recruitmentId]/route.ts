import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  getDrpeConfigurationByRecruitmentId,
  saveDrpeDraft,
  transitionDrpeWorkflow,
} from "@/lib/db/repositories";

const saveDraftSchema = z.object({
  document: z.unknown(),
  changeSummary: z.string().trim().min(2).max(300).default("Updated draft via Studio"),
  expectedConcurrencyVersion: z.number().int().optional(),
});

const workflowSchema = z.object({
  action: z.enum(["submit_review", "verify", "publish", "rollback"]),
  versionId: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  sourceTitle: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
});

async function getRecruitmentScope(recruitmentId: string) {
  const prisma = getPrismaClient();
  const rec = await prisma.recruitment.findUnique({
    where: { id: recruitmentId },
    select: {
      id: true,
      examinationId: true,
      examination: { select: { organizationId: true } },
    },
  });
  if (!rec) return null;
  return {
    organizationId: rec.examination.organizationId,
    examinationId: rec.examinationId,
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ recruitmentId: string }> }
) {
  try {
    const user = await requireAdmin();
    const { recruitmentId } = await context.params;
    const scope = await getRecruitmentScope(recruitmentId);
    if (!scope) {
      return NextResponse.json({ error: "Recruitment cycle not found." }, { status: 404 });
    }
    if (
      !hasPermission(user, "RECRUITMENT_READ", scope) &&
      !hasPermission(user, "RECRUITMENT_MANAGE", scope)
    ) {
      return NextResponse.json({ error: "Forbidden for this recruitment cycle." }, { status: 403 });
    }

    const config = await getDrpeConfigurationByRecruitmentId(recruitmentId);
    return NextResponse.json({ configuration: config });
  } catch (err) {
    return handleApiError(err, "Failed to load DRPE configuration.");
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ recruitmentId: string }> }
) {
  try {
    const user = await requireAdmin();
    const { recruitmentId } = await context.params;
    const scope = await getRecruitmentScope(recruitmentId);
    if (!scope) {
      return NextResponse.json({ error: "Recruitment cycle not found." }, { status: 404 });
    }
    if (!hasPermission(user, "RECRUITMENT_MANAGE", scope)) {
      return NextResponse.json({ error: "Forbidden: RECRUITMENT_MANAGE required." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = saveDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload." }, { status: 400 });
    }

    const result = await saveDrpeDraft({
      recruitmentId,
      document: parsed.data.document,
      changeSummary: parsed.data.changeSummary,
      expectedConcurrencyVersion: parsed.data.expectedConcurrencyVersion,
      actor: { actorId: user.id, actorRole: user.role },
    });

    return NextResponse.json({
      ok: true,
      configuration: result.config,
      version: result.version,
      validation: result.validation.stats,
    });
  } catch (err) {
    return handleApiError(err, "Failed to save DRPE draft.");
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ recruitmentId: string }> }
) {
  try {
    const user = await requireAdmin();
    const { recruitmentId } = await context.params;
    const scope = await getRecruitmentScope(recruitmentId);
    if (!scope) {
      return NextResponse.json({ error: "Recruitment cycle not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = workflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid action." }, { status: 400 });
    }

    const { action } = parsed.data;
    if (action === "verify" && !hasPermission(user, "VERIFICATION_APPROVE", scope)) {
      return NextResponse.json({ error: "Forbidden: VERIFICATION_APPROVE required." }, { status: 403 });
    }
    if ((action === "publish" || action === "rollback") && !hasPermission(user, "PUBLISH_RECRUITMENT", scope)) {
      return NextResponse.json({ error: "Forbidden: PUBLISH_RECRUITMENT required." }, { status: 403 });
    }
    if (action === "submit_review" && !hasPermission(user, "RECRUITMENT_MANAGE", scope)) {
      return NextResponse.json({ error: "Forbidden: RECRUITMENT_MANAGE required." }, { status: 403 });
    }

    const updated = await transitionDrpeWorkflow({
      recruitmentId,
      ...parsed.data,
      actor: { actorId: user.id, actorRole: user.role },
    });

    return NextResponse.json({ ok: true, configuration: updated });
  } catch (err) {
    return handleApiError(err, "Failed to transition DRPE workflow.");
  }
}
