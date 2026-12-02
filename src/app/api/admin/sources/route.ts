import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canManageOrganisation, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { safeUrlSchema } from "@/features/recruitment-profile/schemas/drpeSchema";
import {
  listSourceVerificationOverview,
  recordFieldProvenance,
  registerOfficialSource,
  transitionFieldProvenanceStatus,
  verifyOfficialSource,
} from "@/lib/db/repositories";

const registerSourceSchema = z.object({
  action: z.literal("register_source"),
  recruitmentId: z.string().min(1),
  postId: z.string().optional(),
  title: z.string().trim().min(3).max(200),
  sourceOrganization: z.string().trim().min(2).max(160).optional(),
  sourceType: z.string().trim().min(2).max(60).default("OFFICIAL_PORTAL"),
  classification: z
    .enum([
      "OFFICIAL_RECRUITMENT_PORTAL",
      "OFFICIAL_NOTIFICATION",
      "OFFICIAL_CORRIGENDUM",
      "OFFICIAL_RESULT",
      "OFFICIAL_ADMIT_CARD",
      "OFFICIAL_CUTOFF_NOTICE",
      "OFFICIAL_SYLLABUS",
      "OFFICIAL_DEPARTMENT_PAGE",
      "GOVERNMENT_SOURCE",
      "SUPPLEMENTARY_SOURCE",
    ])
    .optional(),
  url: safeUrlSchema,
  publicationDate: z.string().optional(),
  notes: z.string().max(500).optional(),
});

const verifySourceSchema = z.object({
  action: z.literal("verify_source"),
  sourceId: z.string().min(1),
  status: z.enum(["VERIFIED", "UNVERIFIED"]),
  notes: z.string().max(500).optional(),
});

const recordProvenanceSchema = z.object({
  action: z.literal("record_provenance"),
  entityType: z.enum(["RECRUITMENT", "POST", "STAGE", "DATE", "CUTOFF", "SYLLABUS"]),
  entityId: z.string().min(1),
  recruitmentId: z.string().optional(),
  postId: z.string().optional(),
  fieldIdentifier: z.string().min(1).max(120),
  informationCategory: z.string().max(60).optional(),
  currentValue: z.string().min(1).max(1000),
  sourceId: z.string().min(1),
  evidenceText: z.string().max(1000).optional(),
  clauseReference: z.string().max(200).optional(),
  corrigendumRef: z.string().max(200).optional(),
  reasonForChange: z.string().max(500).optional(),
  verificationStatus: z
    .enum([
      "DRAFT",
      "PENDING_VERIFICATION",
      "VERIFIED",
      "PUBLISHED",
      "CORRECTION_REQUIRED",
      "CONFLICTING",
      "OUTDATED",
      "ARCHIVED",
      "PENDING_RESEARCH",
    ])
    .optional(),
});

const verifyProvenanceSchema = z.object({
  action: z.literal("verify_provenance"),
  provenanceId: z.string().min(1),
  verificationStatus: z.enum([
    "DRAFT",
    "PENDING_VERIFICATION",
    "VERIFIED",
    "PUBLISHED",
    "CORRECTION_REQUIRED",
    "CONFLICTING",
    "OUTDATED",
    "ARCHIVED",
    "PENDING_RESEARCH",
  ]),
  notes: z.string().max(500).optional(),
  resolveConflict: z.boolean().optional(),
});

const updateBacklogSchema = z.object({
  action: z.literal("update_backlog"),
  backlogId: z.string().min(1),
  status: z.enum([
    "PENDING_RESEARCH",
    "PENDING_VERIFICATION",
    "VERIFIED",
    "ARCHIVED",
    "OUTDATED",
  ]),
  resolutionNotes: z.string().max(500).optional(),
});

export async function GET() {
  try {
    const user = await requireAdmin();
    const scopedOrgIds =
      user.role === "SUPER_ADMIN"
        ? null
        : user.permissions
            .filter((p) => p.organizationId)
            .map((p) => p.organizationId as string);
    const overview = await listSourceVerificationOverview(scopedOrgIds);
    return NextResponse.json(overview);
  } catch (err) {
    return handleApiError(err, "Failed to load source verification overview.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await req.json();
    const actor = { actorId: user.id, actorRole: user.role };
    const prisma = getPrismaClient();

    if (body?.action === "register_source") {
      const parsed = registerSourceSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid source." }, { status: 400 });
      }
      const rec = await prisma.recruitment.findUnique({
        where: { id: parsed.data.recruitmentId },
        include: { examination: { select: { organizationId: true } } },
      });
      if (!rec) return NextResponse.json({ error: "Recruitment not found." }, { status: 404 });
      if (!canManageOrganisation(user, rec.examination.organizationId)) {
        return NextResponse.json({ error: "Forbidden for this organisation." }, { status: 403 });
      }

      const source = await registerOfficialSource(
        {
          ...parsed.data,
          publicationDate: parsed.data.publicationDate
            ? new Date(parsed.data.publicationDate)
            : new Date(),
        },
        actor
      );
      return NextResponse.json({ source }, { status: 201 });
    }

    if (body?.action === "verify_source") {
      const parsed = verifySourceSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid verify_source payload." }, { status: 400 });
      }
      const existing = await prisma.officialSource.findUnique({ where: { id: parsed.data.sourceId } });
      if (!existing) return NextResponse.json({ error: "Source not found." }, { status: 404 });
      if (existing.organizationId && !canManageOrganisation(user, existing.organizationId)) {
        return NextResponse.json({ error: "Forbidden for this organisation." }, { status: 403 });
      }
      const source = await verifyOfficialSource(parsed.data, actor);
      return NextResponse.json({ source });
    }

    if (body?.action === "record_provenance") {
      const parsed = recordProvenanceSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid provenance." }, { status: 400 });
      }
      const src = await prisma.officialSource.findUnique({ where: { id: parsed.data.sourceId } });
      if (!src) return NextResponse.json({ error: "Source not found." }, { status: 404 });
      if (src.organizationId && !canManageOrganisation(user, src.organizationId)) {
        return NextResponse.json({ error: "Forbidden for this organisation." }, { status: 403 });
      }
      const provenance = await recordFieldProvenance(parsed.data, actor);
      return NextResponse.json({ provenance }, { status: 201 });
    }

    if (body?.action === "verify_provenance") {
      const parsed = verifyProvenanceSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid verify_provenance payload." }, { status: 400 });
      }
      const prov = await prisma.fieldProvenance.findUnique({
        where: { id: parsed.data.provenanceId },
        include: { source: { select: { organizationId: true } } },
      });
      if (!prov) return NextResponse.json({ error: "Provenance record not found." }, { status: 404 });
      if (prov.source.organizationId && !canManageOrganisation(user, prov.source.organizationId)) {
        return NextResponse.json({ error: "Forbidden for this organisation." }, { status: 403 });
      }
      const provenance = await transitionFieldProvenanceStatus(parsed.data, actor);
      return NextResponse.json({ provenance });
    }

    if (body?.action === "update_backlog") {
      const parsed = updateBacklogSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid update_backlog payload." }, { status: 400 });
      }
      const item = await withDatabaseTransaction(async (tx) => {
        const updated = await tx.researchBacklogItem.update({
          where: { id: parsed.data.backlogId },
          data: {
            status: parsed.data.status,
            resolutionNotes: parsed.data.resolutionNotes,
            lastResearchDate: new Date(),
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "RESEARCH_BACKLOG_UPDATED",
            entityType: "ResearchBacklogItem",
            entityId: updated.id,
            detail: `Updated backlog ${updated.dedupeKey} to ${parsed.data.status}.`,
          },
        });
        return updated;
      });
      return NextResponse.json({ backlogItem: item });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return handleApiError(err, "Failed to update source provenance.");
  }
}
