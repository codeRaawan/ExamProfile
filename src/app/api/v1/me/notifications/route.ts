import { NextRequest, NextResponse } from "next/server";
import { NotificationEventType } from "@prisma/client";
import { z } from "zod";
import { getPrismaClient } from "@/lib/db/prisma";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";
import { parseNotificationPreferences } from "@/lib/notifications/personalizedNotifications";

const PRIVATE_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

const patchBodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("MARK_ALL_READ"),
  }),
  z.object({
    action: z.literal("UPDATE_PREFERENCES"),
    preferences: z.object({
      recruitmentUpdates: z.boolean(),
      deadlineReminders: z.boolean(),
      examDateReminders: z.boolean(),
      admitCardAndResultUpdates: z.boolean(),
    }),
  }),
]);

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req, 60);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const filter = searchParams.get("filter") ?? "all";
  const eventTypeParam = searchParams.get("eventType");
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 25)));
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0));

  const prisma = getPrismaClient();

  const whereClause = {
    userId: auth.userId,
    ...(filter === "unread" ? { isRead: false } : filter === "read" ? { isRead: true } : {}),
    ...(eventTypeParam && eventTypeParam !== "ALL"
      ? { event: { eventType: eventTypeParam as NotificationEventType } }
      : {}),
  };

  const [rows, totalCount, unreadCount, profile] = await Promise.all([
    prisma.candidateNotification.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
      include: {
        event: {
          include: {
            recruitment: {
              select: {
                id: true,
                slug: true,
                title: true,
                examination: {
                  select: {
                    shortName: true,
                    organization: {
                      select: { shortName: true, name: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.candidateNotification.count({ where: whereClause }),
    prisma.candidateNotification.count({ where: { userId: auth.userId, isRead: false } }),
    prisma.userProfile.findFirst({
      where: { OR: [{ userId: auth.userId }, { id: auth.userId }] },
      select: { notificationPreferences: true },
    }),
  ]);

  return NextResponse.json(
    {
      apiVersion: "v1",
      userId: auth.userId,
      count: totalCount,
      unreadCount,
      preferences: parseNotificationPreferences(profile?.notificationPreferences),
      data: rows.map((row) => ({
        id: row.id,
        eventId: row.eventId,
        isRead: row.isRead,
        readAt: row.readAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
        eventType: row.event.eventType,
        title: row.event.title,
        message: row.event.message,
        sourceUrl: row.event.sourceUrl,
        sourceVerificationStatus: row.event.sourceVerificationStatus,
        targetTab: row.event.targetTab,
        recruitmentId: row.event.recruitmentId,
        recruitmentSlug: row.event.recruitment.slug,
        recruitmentTitle: row.event.recruitment.title,
        organizationShortName: row.event.recruitment.examination.organization.shortName,
        organizationName: row.event.recruitment.examination.organization.name,
        examinationShortName: row.event.recruitment.examination.shortName,
      })),
    },
    { headers: PRIVATE_CACHE_HEADERS }
  );
}

export async function PATCH(req: NextRequest) {
  const limited = withRateLimit(req, 30);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json().catch(() => null);
  const parsed = patchBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid notification action." },
      { status: 400 }
    );
  }

  const prisma = getPrismaClient();

  if (parsed.data.action === "MARK_ALL_READ") {
    const res = await prisma.candidateNotification.updateMany({
      where: { userId: auth.userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return NextResponse.json(
      { ok: true, updatedCount: res.count },
      { headers: PRIVATE_CACHE_HEADERS }
    );
  }

  const profile = await prisma.userProfile.findFirst({
    where: { OR: [{ userId: auth.userId }, { id: auth.userId }] },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Candidate profile not found." }, { status: 404 });
  }

  await prisma.userProfile.update({
    where: { id: profile.id },
    data: { notificationPreferences: parsed.data.preferences },
  });

  return NextResponse.json(
    { ok: true, preferences: parsed.data.preferences },
    { headers: PRIVATE_CACHE_HEADERS }
  );
}
