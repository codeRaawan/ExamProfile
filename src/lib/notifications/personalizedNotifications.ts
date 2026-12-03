import { NotificationEventType, Prisma, VerificationStatus } from "@prisma/client";
import { getPrismaClient } from "@/lib/db/prisma";

export interface CandidateNotificationPreferences {
  recruitmentUpdates: boolean;
  deadlineReminders: boolean;
  examDateReminders: boolean;
  admitCardAndResultUpdates: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: CandidateNotificationPreferences = {
  recruitmentUpdates: true,
  deadlineReminders: true,
  examDateReminders: true,
  admitCardAndResultUpdates: true,
};

export function parseNotificationPreferences(
  raw: unknown
): CandidateNotificationPreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;
  return {
    recruitmentUpdates:
      typeof obj.recruitmentUpdates === "boolean"
        ? obj.recruitmentUpdates
        : DEFAULT_NOTIFICATION_PREFERENCES.recruitmentUpdates,
    deadlineReminders:
      typeof obj.deadlineReminders === "boolean"
        ? obj.deadlineReminders
        : DEFAULT_NOTIFICATION_PREFERENCES.deadlineReminders,
    examDateReminders:
      typeof obj.examDateReminders === "boolean"
        ? obj.examDateReminders
        : DEFAULT_NOTIFICATION_PREFERENCES.examDateReminders,
    admitCardAndResultUpdates:
      typeof obj.admitCardAndResultUpdates === "boolean"
        ? obj.admitCardAndResultUpdates
        : DEFAULT_NOTIFICATION_PREFERENCES.admitCardAndResultUpdates,
  };
}

export function isPreferenceEnabledForEvent(
  prefs: CandidateNotificationPreferences,
  eventType: NotificationEventType
): boolean {
  if (!prefs.recruitmentUpdates) return false;
  if (eventType === "APPLICATION_DEADLINE_APPROACHING") {
    return prefs.deadlineReminders;
  }
  if (eventType === "EXAM_DATE_ANNOUNCED" || eventType === "EXAM_DATE_CHANGED") {
    return prefs.examDateReminders;
  }
  if (
    eventType === "ADMIT_CARD_AVAILABLE" ||
    eventType === "ANSWER_KEY_AVAILABLE" ||
    eventType === "RESULT_DECLARED"
  ) {
    return prefs.admitCardAndResultUpdates;
  }
  return true;
}

export function isSubscriptionActive(params: {
  isInterested?: boolean;
  isWatchlisted?: boolean;
  isApplied?: boolean;
}): boolean {
  return Boolean(params.isInterested || params.isWatchlisted || params.isApplied);
}

type DbClient = Prisma.TransactionClient | ReturnType<typeof getPrismaClient>;

export async function getSubscribedCandidatesForRecruitment(
  recruitmentId: string,
  db?: DbClient
): Promise<Array<{ userId: string; preferences: CandidateNotificationPreferences }>> {
  const client = db ?? getPrismaClient();

  const [bookmarks, applications] = await Promise.all([
    client.bookmark.findMany({
      where: { recruitmentId },
      select: {
        user: {
          select: {
            userId: true,
            notificationPreferences: true,
          },
        },
      },
    }),
    client.userApplication.findMany({
      where: { recruitmentId, isArchived: false },
      select: {
        user: {
          select: {
            userId: true,
            notificationPreferences: true,
          },
        },
      },
    }),
  ]);

  const byUserId = new Map<string, CandidateNotificationPreferences>();
  for (const row of [...bookmarks, ...applications]) {
    const uid = row.user?.userId;
    if (!uid) continue;
    if (!byUserId.has(uid)) {
      byUserId.set(uid, parseNotificationPreferences(row.user.notificationPreferences));
    }
  }

  return Array.from(byUserId.entries()).map(([userId, preferences]) => ({
    userId,
    preferences,
  }));
}

export interface PublishRecruitmentEventInput {
  recruitmentId: string;
  eventType: NotificationEventType;
  title: string;
  message: string;
  sourceUrl?: string | null;
  sourceVerificationStatus: VerificationStatus;
  changedField?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  targetTab?: string | null;
  dedupeKey?: string | null;
}

export async function publishRecruitmentNotificationEvent(
  input: PublishRecruitmentEventInput,
  db?: DbClient
): Promise<{
  created: boolean;
  reason?: string;
  eventId?: string;
  deliveredCount: number;
}> {
  // Never emit official notifications for unverified data
  if (input.sourceVerificationStatus !== "VERIFIED") {
    return { created: false, reason: "UNVERIFIED_SOURCE", deliveredCount: 0 };
  }

  // Never emit events for unchanged values
  if (
    input.oldValue !== undefined &&
    input.newValue !== undefined &&
    input.oldValue !== null &&
    input.newValue !== null &&
    String(input.oldValue).trim() === String(input.newValue).trim()
  ) {
    return { created: false, reason: "UNCHANGED_VALUE", deliveredCount: 0 };
  }

  const client = db ?? getPrismaClient();

  const recruitment = await client.recruitment.findUnique({
    where: { id: input.recruitmentId },
    select: {
      id: true,
      examinationId: true,
      examination: { select: { organizationId: true } },
    },
  });
  if (!recruitment) {
    return { created: false, reason: "RECRUITMENT_NOT_FOUND", deliveredCount: 0 };
  }

  if (input.dedupeKey) {
    const existingEvent = await client.recruitmentNotificationEvent.findUnique({
      where: { dedupeKey: input.dedupeKey },
      select: { id: true },
    });
    if (existingEvent) {
      return {
        created: false,
        reason: "DUPLICATE_EVENT",
        eventId: existingEvent.id,
        deliveredCount: 0,
      };
    }
  }

  const event = await client.recruitmentNotificationEvent.create({
    data: {
      recruitmentId: recruitment.id,
      organizationId: recruitment.examination.organizationId,
      examinationId: recruitment.examinationId,
      eventType: input.eventType,
      title: input.title,
      message: input.message,
      sourceUrl: input.sourceUrl ?? null,
      sourceVerificationStatus: input.sourceVerificationStatus,
      changedField: input.changedField ?? null,
      oldValue: input.oldValue ?? null,
      newValue: input.newValue ?? null,
      targetTab: input.targetTab ?? null,
      dedupeKey: input.dedupeKey ?? null,
    },
  });

  const subscribers = await getSubscribedCandidatesForRecruitment(recruitment.id, client);
  const eligibleUserIds = subscribers
    .filter((sub) => isPreferenceEnabledForEvent(sub.preferences, input.eventType))
    .map((sub) => sub.userId);

  if (eligibleUserIds.length === 0) {
    return { created: true, eventId: event.id, deliveredCount: 0 };
  }

  const res = await client.candidateNotification.createMany({
    data: eligibleUserIds.map((userId) => ({
      userId,
      eventId: event.id,
      isRead: false,
    })),
    skipDuplicates: true,
  });

  return {
    created: true,
    eventId: event.id,
    deliveredCount: res.count,
  };
}

export interface RecruitmentChangeSnapshot {
  id: string;
  title: string;
  status: string;
  verificationStatus: VerificationStatus;
  applicationStart: string;
  applicationEnd: string;
  examDateText: string;
  totalVacancies: number;
  sourceUrl?: string | null;
}

export async function detectAndPublishRecruitmentChanges(
  before: RecruitmentChangeSnapshot,
  after: RecruitmentChangeSnapshot,
  db?: DbClient
) {
  if (after.verificationStatus !== "VERIFIED") {
    return { eventsCreated: 0, deliveredCount: 0 };
  }

  const results: Array<{ created: boolean; deliveredCount: number }> = [];

  if (before.applicationEnd !== after.applicationEnd && after.applicationEnd) {
    const isExtended = after.applicationEnd > before.applicationEnd;
    results.push(
      await publishRecruitmentNotificationEvent(
        {
          recruitmentId: after.id,
          eventType: isExtended
            ? "APPLICATION_DEADLINE_EXTENDED"
            : "APPLICATION_DEADLINE_CHANGED",
          title: `${after.title} — ${
            isExtended ? "Application Deadline Extended" : "Application Deadline Updated"
          }`,
          message: `Official application deadline updated from ${before.applicationEnd} to ${after.applicationEnd}.`,
          sourceUrl: after.sourceUrl,
          sourceVerificationStatus: after.verificationStatus,
          changedField: "applicationEnd",
          oldValue: before.applicationEnd,
          newValue: after.applicationEnd,
          targetTab: "dates",
          dedupeKey: `rec-change:${after.id}:applicationEnd:${before.applicationEnd}->${after.applicationEnd}`,
        },
        db
      )
    );
  }

  if (before.totalVacancies !== after.totalVacancies) {
    results.push(
      await publishRecruitmentNotificationEvent(
        {
          recruitmentId: after.id,
          eventType: "VACANCY_UPDATED",
          title: `${after.title} — Vacancy Updated`,
          message: `Verified total vacancies updated from ${before.totalVacancies.toLocaleString("en-IN")} to ${after.totalVacancies.toLocaleString("en-IN")}.`,
          sourceUrl: after.sourceUrl,
          sourceVerificationStatus: after.verificationStatus,
          changedField: "totalVacancies",
          oldValue: String(before.totalVacancies),
          newValue: String(after.totalVacancies),
          targetTab: "vacancies",
          dedupeKey: `rec-change:${after.id}:totalVacancies:${before.totalVacancies}->${after.totalVacancies}`,
        },
        db
      )
    );
  }

  if (before.examDateText !== after.examDateText && after.examDateText) {
    results.push(
      await publishRecruitmentNotificationEvent(
        {
          recruitmentId: after.id,
          eventType: before.examDateText ? "EXAM_DATE_CHANGED" : "EXAM_DATE_ANNOUNCED",
          title: `${after.title} — Exam Schedule ${
            before.examDateText ? "Updated" : "Announced"
          }`,
          message: `Official examination schedule: ${after.examDateText}.`,
          sourceUrl: after.sourceUrl,
          sourceVerificationStatus: after.verificationStatus,
          changedField: "examDateText",
          oldValue: before.examDateText,
          newValue: after.examDateText,
          targetTab: "dates",
          dedupeKey: `rec-change:${after.id}:examDate:${before.examDateText}->${after.examDateText}`,
        },
        db
      )
    );
  }

  if (before.status !== "CANCELLED" && after.status === "CANCELLED") {
    results.push(
      await publishRecruitmentNotificationEvent(
        {
          recruitmentId: after.id,
          eventType: "RECRUITMENT_CANCELLED",
          title: `${after.title} — Recruitment Cancelled`,
          message: "Official notice indicates this recruitment cycle has been cancelled.",
          sourceUrl: after.sourceUrl,
          sourceVerificationStatus: after.verificationStatus,
          changedField: "status",
          oldValue: before.status,
          newValue: after.status,
          targetTab: "overview",
          dedupeKey: `rec-change:${after.id}:status:CANCELLED`,
        },
        db
      )
    );
  }

  return {
    eventsCreated: results.filter((r) => r.created).length,
    deliveredCount: results.reduce((sum, r) => sum + r.deliveredCount, 0),
  };
}

export async function generateSubscribedDeadlineReminders(
  now = new Date(),
  db?: DbClient
): Promise<{ eventsCreated: number; deliveredCount: number }> {
  const client = db ?? getPrismaClient();
  const activeVerified = await client.recruitment.findMany({
    where: {
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
    },
    select: {
      id: true,
      title: true,
      applicationEnd: true,
      sources: {
        where: { isArchived: false },
        take: 1,
        select: { url: true },
      },
    },
  });

  let eventsCreated = 0;
  let deliveredCount = 0;

  for (const rec of activeVerified) {
    const endIso = rec.applicationEnd.toISOString().slice(0, 10);
    const endDate = new Date(`${endIso}T23:59:59Z`);
    if (Number.isNaN(endDate.getTime())) continue;
    const diffDays = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0 || diffDays > 7) continue;

    const intervalBucket = diffDays <= 1 ? "1d" : diffDays <= 3 ? "3d" : "7d";
    const res = await publishRecruitmentNotificationEvent(
      {
        recruitmentId: rec.id,
        eventType: "APPLICATION_DEADLINE_APPROACHING",
        title: `${rec.title} — Application Deadline Approaching`,
        message: `Application closes on ${endIso} (${diffDays} day(s) remaining).`,
        sourceUrl: rec.sources[0]?.url ?? null,
        sourceVerificationStatus: "VERIFIED",
        changedField: "applicationEnd",
        newValue: endIso,
        targetTab: "dates",
        dedupeKey: `reminder:DEADLINE:${rec.id}:${endIso}:${intervalBucket}`,
      },
      client
    );
    if (res.created) eventsCreated += 1;
    deliveredCount += res.deliveredCount;
  }

  return { eventsCreated, deliveredCount };
}
