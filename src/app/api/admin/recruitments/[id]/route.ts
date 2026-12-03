import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { detectAndPublishRecruitmentChanges } from "@/lib/notifications/personalizedNotifications";
import {
  getAdminRecruitmentWorkspace,
  recordRecruitmentCorrigendum,
  updateRecruitmentOverview,
  upsertRecruitmentPostWithDetails,
  upsertRecruitmentSyllabus,
} from "@/lib/db/repositories";

const overviewPatchSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  advtNumber: z.string().trim().min(1).max(80).optional(),
  department: z.string().trim().min(2).max(160).optional(),
  state: z.string().trim().min(2).max(80).optional(),
  status: z.enum(["UPCOMING", "ACTIVE", "CLOSED", "RESULT_ANNOUNCED", "ARCHIVED"]).optional(),
  totalVacancies: z.number().int().min(0).optional(),
  payLevel: z.string().trim().max(80).optional(),
  basicPay: z.number().int().min(0).optional(),
  estimatedGross: z.number().int().min(0).optional(),
  estimatedInHand: z.number().int().min(0).optional(),
  applicationFeeGen: z.number().int().min(0).optional(),
  applicationFeeRes: z.number().int().min(0).optional(),
  examDateText: z.string().trim().max(160).optional(),
  summary: z.string().trim().min(10).max(2500).optional(),
  verificationStatus: z.enum(["ILLUSTRATIVE_DEMO", "UNVERIFIED", "VERIFIED"]).optional(),
});

const upsertPostSchema = z.object({
  action: z.literal("upsert_post"),
  id: z.string().optional(),
  slug: z.string().trim().min(2).max(120),
  postName: z.string().trim().min(2).max(160),
  department: z.string().trim().min(2).max(160),
  ministry: z.string().trim().min(2).max(160),
  postingLocations: z.string().trim().min(2).max(200),
  responsibilities: z.string().trim().min(2).max(1000),
  promotionHierarchy: z.array(z.string()).default([]),
  salary: z.object({
    payLevel: z.string().min(1),
    basicPay: z.number().int().min(0),
    allowances: z.string().default("DA, HRA, TA"),
    deductions: z.string().default("NPS, Income Tax"),
    grossSalaryEstimate: z.number().int().min(0),
    inHandSalaryEstimate: z.number().int().min(0),
    isEstimate: z.boolean().default(true),
    source: z.string().default("Official Pay Matrix"),
    verificationStatus: z.enum(["ILLUSTRATIVE_DEMO", "UNVERIFIED", "VERIFIED"]).default("UNVERIFIED"),
  }),
  vacancy: z.object({
    ur: z.number().int().min(0).nullable().default(null),
    obc: z.number().int().min(0).nullable().default(null),
    ews: z.number().int().min(0).nullable().default(null),
    sc: z.number().int().min(0).nullable().default(null),
    st: z.number().int().min(0).nullable().default(null),
    pwbd: z.number().int().min(0).nullable().default(null),
    total: z.number().int().min(0).nullable().default(null),
    source: z.string().default("Official Notification"),
    verificationStatus: z.enum(["ILLUSTRATIVE_DEMO", "UNVERIFIED", "VERIFIED"]).default("UNVERIFIED"),
  }),
  eligibility: z.object({
    version: z.string().default("2026.1"),
    minAge: z.number().int().min(16).max(60),
    maxAge: z.number().int().min(18).max(65),
    ageReferenceDate: z.string().default("2026-08-01"),
    qualification: z.string().min(2),
    requiredEducation: z.enum(["TENTH", "TWELFTH", "DIPLOMA", "GRADUATE", "POST_GRADUATE", "PHD"]),
    physicalStandards: z.string().nullable().optional(),
    postSpecificNotes: z.array(z.string()).default([]),
    source: z.string().default("Official Notification"),
    verificationStatus: z.enum(["ILLUSTRATIVE_DEMO", "UNVERIFIED", "VERIFIED"]).default("UNVERIFIED"),
  }),
});

const upsertDateSchema = z.object({
  action: z.literal("upsert_date"),
  id: z.string().optional(),
  label: z.string().trim().min(2).max(160),
  eventType: z.string().trim().min(2).max(40),
  date: z.string(),
  isTentative: z.boolean().default(false),
});

const upsertStageSchema = z.object({
  action: z.literal("upsert_stage"),
  id: z.string().optional(),
  order: z.number().int().min(1).max(20),
  name: z.string().trim().min(2).max(160),
  mode: z.string().trim().min(2).max(80),
  duration: z.string().trim().min(1).max(80),
  totalMarks: z.number().int().min(0),
  negativeMark: z.string().nullable().optional(),
  description: z.string().trim().min(2).max(1000),
});

const upsertSyllabusSchema = z.object({
  action: z.literal("upsert_syllabus"),
  id: z.string().optional(),
  version: z.string().trim().min(1).max(40),
  title: z.string().trim().min(3).max(200),
  changeNote: z.string().max(500).optional(),
  effectiveYear: z.number().int().min(2000).max(2050).optional(),
  isHistorical: z.boolean().optional(),
  sourceUrl: z.string().url().optional(),
  verificationStatus: z.enum(["ILLUSTRATIVE_DEMO", "UNVERIFIED", "VERIFIED"]).optional(),
  subjects: z.array(
    z.object({
      name: z.string().min(1),
      order: z.number().int().min(1),
      topics: z.array(
        z.object({
          unit: z.string().min(1),
          topic: z.string().min(1),
          subtopics: z.array(z.string()).default([]),
        })
      ),
    })
  ),
});

const corrigendumSchema = z.object({
  action: z.literal("record_corrigendum"),
  postId: z.string().optional(),
  fieldIdentifier: z.string().min(1).max(120),
  informationCategory: z.string().min(1).max(60),
  newValue: z.string().min(1).max(1000),
  sourceId: z.string().min(1),
  corrigendumRef: z.string().min(1).max(160),
  reasonForChange: z.string().min(2).max(500),
});

async function resolveScope(idOrSlug: string) {
  const prisma = getPrismaClient();
  return prisma.recruitment.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    select: {
      id: true,
      examinationId: true,
      examination: { select: { organizationId: true } },
    },
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAdmin();
    const { id } = await params;
    const recScope = await resolveScope(id);
    if (!recScope) {
      return NextResponse.json({ error: "Recruitment not found." }, { status: 404 });
    }
    const scope = {
      organizationId: recScope.examination.organizationId,
      examinationId: recScope.examinationId,
    };
    if (
      !hasPermission(user, "RECRUITMENT_MANAGE", scope) &&
      !hasPermission(user, "ORGANISATION_MANAGE", { organizationId: scope.organizationId }) &&
      user.role !== "SUPER_ADMIN"
    ) {
      return NextResponse.json({ error: "Forbidden for this organisation." }, { status: 403 });
    }

    const workspace = await getAdminRecruitmentWorkspace(recScope.id);
    return NextResponse.json(workspace);
  } catch (err) {
    return handleApiError(err, "Failed to load recruitment workspace.");
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAdmin();
    const { id } = await params;
    const recScope = await resolveScope(id);
    if (!recScope) {
      return NextResponse.json({ error: "Recruitment not found." }, { status: 404 });
    }
    const scope = {
      organizationId: recScope.examination.organizationId,
      examinationId: recScope.examinationId,
    };
    if (!hasPermission(user, "RECRUITMENT_MANAGE", scope)) {
      return NextResponse.json({ error: "Forbidden: RECRUITMENT_MANAGE required." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = overviewPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload." }, { status: 400 });
    }

    const prisma = getPrismaClient();
    const before = await prisma.recruitment.findUnique({
      where: { id: recScope.id },
      select: {
        id: true,
        title: true,
        status: true,
        verificationStatus: true,
        applicationStart: true,
        applicationEnd: true,
        examDateText: true,
        totalVacancies: true,
        sources: { where: { isArchived: false }, take: 1, select: { url: true } },
      },
    });

    const updated = await updateRecruitmentOverview(recScope.id, parsed.data, {
      actorId: user.id,
      actorRole: user.role,
    });

    if (before) {
      await detectAndPublishRecruitmentChanges(
        {
          id: before.id,
          title: before.title,
          status: before.status,
          verificationStatus: before.verificationStatus,
          applicationStart: before.applicationStart.toISOString().slice(0, 10),
          applicationEnd: before.applicationEnd.toISOString().slice(0, 10),
          examDateText: before.examDateText,
          totalVacancies: before.totalVacancies,
          sourceUrl: before.sources[0]?.url ?? null,
        },
        {
          id: updated.id,
          title: updated.title,
          status: updated.status,
          verificationStatus: updated.verificationStatus,
          applicationStart: updated.applicationStart.toISOString().slice(0, 10),
          applicationEnd: updated.applicationEnd.toISOString().slice(0, 10),
          examDateText: updated.examDateText,
          totalVacancies: updated.totalVacancies,
          sourceUrl: before.sources[0]?.url ?? null,
        }
      );
    }

    return NextResponse.json({ recruitment: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update recruitment overview.");
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAdmin();
    const { id } = await params;
    const recScope = await resolveScope(id);
    if (!recScope) {
      return NextResponse.json({ error: "Recruitment not found." }, { status: 404 });
    }
    const scope = {
      organizationId: recScope.examination.organizationId,
      examinationId: recScope.examinationId,
    };
    if (!hasPermission(user, "RECRUITMENT_MANAGE", scope)) {
      return NextResponse.json({ error: "Forbidden: RECRUITMENT_MANAGE required." }, { status: 403 });
    }

    const body = await req.json();
    const actor = { actorId: user.id, actorRole: user.role };
    const prisma = getPrismaClient();

    if (body?.action === "upsert_post") {
      const parsed = upsertPostSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid post payload." }, { status: 400 });
      }
      const post = await upsertRecruitmentPostWithDetails(
        {
          ...parsed.data,
          recruitmentId: recScope.id,
          eligibility: {
            ...parsed.data.eligibility,
            ageReferenceDate: new Date(parsed.data.eligibility.ageReferenceDate),
          },
        },
        actor
      );
      return NextResponse.json({ post }, { status: 201 });
    }

    if (body?.action === "delete_post" && typeof body.postId === "string") {
      await withDatabaseTransaction(async (tx) => {
        await tx.recruitmentPost.delete({ where: { id: body.postId } });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "RECRUITMENT_POST_DELETED",
            entityType: "RecruitmentPost",
            entityId: body.postId,
            detail: `Deleted post ${body.postId} from ${recScope.id}.`,
          },
        });
      });
      return NextResponse.json({ deleted: true });
    }

    if (body?.action === "upsert_date") {
      const parsed = upsertDateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid date payload." }, { status: 400 });
      }
      const item = await withDatabaseTransaction(async (tx) => {
        const saved = parsed.data.id
          ? await tx.recruitmentDate.update({
              where: { id: parsed.data.id },
              data: {
                label: parsed.data.label,
                eventType: parsed.data.eventType,
                date: new Date(parsed.data.date),
                isTentative: parsed.data.isTentative,
              },
            })
          : await tx.recruitmentDate.create({
              data: {
                recruitmentId: recScope.id,
                label: parsed.data.label,
                eventType: parsed.data.eventType,
                date: new Date(parsed.data.date),
                isTentative: parsed.data.isTentative,
              },
            });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "RECRUITMENT_DATE_SAVED",
            entityType: "RecruitmentDate",
            entityId: saved.id,
            detail: `Saved date "${saved.label}" for ${recScope.id}.`,
          },
        });
        return saved;
      });
      return NextResponse.json({ date: item }, { status: 201 });
    }

    if (body?.action === "delete_date" && typeof body.dateId === "string") {
      await prisma.recruitmentDate.delete({ where: { id: body.dateId } });
      return NextResponse.json({ deleted: true });
    }

    if (body?.action === "upsert_stage") {
      const parsed = upsertStageSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid stage payload." }, { status: 400 });
      }
      const stage = await withDatabaseTransaction(async (tx) => {
        const saved = parsed.data.id
          ? await tx.recruitmentStage.update({
              where: { id: parsed.data.id },
              data: {
                order: parsed.data.order,
                name: parsed.data.name,
                mode: parsed.data.mode,
                duration: parsed.data.duration,
                totalMarks: parsed.data.totalMarks,
                negativeMark: parsed.data.negativeMark ?? null,
                description: parsed.data.description,
              },
            })
          : await tx.recruitmentStage.create({
              data: {
                recruitmentId: recScope.id,
                order: parsed.data.order,
                name: parsed.data.name,
                mode: parsed.data.mode,
                duration: parsed.data.duration,
                totalMarks: parsed.data.totalMarks,
                negativeMark: parsed.data.negativeMark ?? null,
                description: parsed.data.description,
              },
            });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "RECRUITMENT_STAGE_SAVED",
            entityType: "RecruitmentStage",
            entityId: saved.id,
            detail: `Saved stage "${saved.name}" for ${recScope.id}.`,
          },
        });
        return saved;
      });
      return NextResponse.json({ stage }, { status: 201 });
    }

    if (body?.action === "upsert_syllabus") {
      const parsed = upsertSyllabusSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid syllabus." }, { status: 400 });
      }
      const syllabus = await upsertRecruitmentSyllabus(
        {
          ...parsed.data,
          examinationId: recScope.examinationId,
          recruitmentId: recScope.id,
        },
        actor
      );
      return NextResponse.json({ syllabus }, { status: 201 });
    }

    if (body?.action === "record_corrigendum") {
      const parsed = corrigendumSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid corrigendum." }, { status: 400 });
      }
      const provenance = await recordRecruitmentCorrigendum(
        { ...parsed.data, recruitmentId: recScope.id },
        actor
      );
      return NextResponse.json({ provenance }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return handleApiError(err, "Failed to update recruitment workspace.");
  }
}
