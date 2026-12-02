import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { safeUrlSchema } from "@/features/recruitment-profile/schemas/drpeSchema";

const addSourceSchema = z.object({
  action: z.literal("add_source"),
  organizationId: z.string().min(1),
  recruitmentId: z.string().min(1),
  label: z.string().trim().min(2).max(160),
  url: safeUrlSchema,
  sourceKind: z.string().trim().min(2).max(60).default("NOTICE_BOARD"),
  frequency: z.string().trim().default("1h"),
});

const reviewEventSchema = z.object({
  action: z.literal("review_event"),
  eventId: z.string().min(1),
  verificationStatus: z.enum(["VERIFIED", "UNVERIFIED"]),
});

export async function GET() {
  try {
    await requireAdmin();
    const prisma = getPrismaClient();
    const [sources, events, logs] = await Promise.all([
      prisma.monitoredOfficialSource.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.officialRecruitmentEvent.findMany({ orderBy: { detectionTimestamp: "desc" }, take: 50 }),
      prisma.sourceCheckLog.findMany({ orderBy: { checkedAt: "desc" }, take: 50 }),
    ]);
    return NextResponse.json({ sources, events, logs });
  } catch (err) {
    return handleApiError(err, "Failed to load monitoring data.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await req.json();

    if (body?.action === "add_source") {
      const parsed = addSourceSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid source." }, { status: 400 });
      }
      const source = await withDatabaseTransaction(async (tx) => {
        const created = await tx.monitoredOfficialSource.create({
          data: {
            organizationId: parsed.data.organizationId,
            recruitmentId: parsed.data.recruitmentId,
            label: parsed.data.label,
            url: parsed.data.url,
            sourceKind: parsed.data.sourceKind,
            frequency: parsed.data.frequency,
            enabled: true,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "MONITORED_SOURCE_ADDED",
            entityType: "MonitoredOfficialSource",
            entityId: created.id,
            detail: `Added public monitored source "${created.label}".`,
          },
        });
        return created;
      });
      return NextResponse.json({ source }, { status: 201 });
    }

    if (body?.action === "review_event") {
      const parsed = reviewEventSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid event review payload." }, { status: 400 });
      }
      const event = await withDatabaseTransaction(async (tx) => {
        const updated = await tx.officialRecruitmentEvent.update({
          where: { id: parsed.data.eventId },
          data: { verificationStatus: parsed.data.verificationStatus },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "MONITORING_EVENT_REVIEWED",
            entityType: "OfficialRecruitmentEvent",
            entityId: updated.id,
            detail: `Marked detected event as ${parsed.data.verificationStatus} (does not auto-overwrite published profile).`,
          },
        });
        return updated;
      });
      return NextResponse.json({ event });
    }

    return NextResponse.json({ error: "Unsupported monitoring action." }, { status: 400 });
  } catch (err) {
    return handleApiError(err, "Failed to process monitoring action.");
  }
}
