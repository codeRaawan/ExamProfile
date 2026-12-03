// @vitest-environment node
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import {
  getSubscribedCandidatesForRecruitment,
  isSubscriptionActive,
  publishRecruitmentNotificationEvent,
} from "@/lib/notifications/personalizedNotifications";

function loadEnvLocal(): Record<string, string> {
  const p = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return {};
  const out: Record<string, string> = {};
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const idx = line.indexOf("=");
    if (idx > 0) {
      out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return out;
}

describe("Batch 12.1 — Account Access & Personalized Recruitment Notifications", () => {
  it("verifies provisioned Admin and Demo Candidate accounts and separates roles", async () => {
    const envLocal = loadEnvLocal();
    const adminEmail = envLocal.DEV_ADMIN_EMAIL || "admin.dev@examprofile.in";
    const adminPass = envLocal.DEV_ADMIN_PASSWORD;
    const candEmail = envLocal.DEV_CANDIDATE_EMAIL || "demo.candidate@examprofile.in";
    const candPass = envLocal.DEV_CANDIDATE_PASSWORD;

    expect(adminPass).toBeTruthy();
    expect(candPass).toBeTruthy();
    expect(adminPass).not.toBe(candPass);

    const prisma = getPrismaClient();
    const admin = await prisma.user.findUnique({ where: { email: adminEmail } });
    const cand = await prisma.user.findUnique({
      where: { email: candEmail },
      include: { profile: true },
    });

    expect(admin?.role).toBe("SUPER_ADMIN");
    expect(admin?.accountStatus).toBe("ACTIVE");
    expect(verifyPassword(adminPass!, admin!.passwordHash)).toBe(true);

    expect(cand?.role).toBe("CANDIDATE");
    expect(cand?.accountStatus).toBe("ACTIVE");
    expect(cand?.profile?.fullName).toBe("Aarav Kumar");
    expect(verifyPassword(candPass!, cand!.passwordHash)).toBe(true);
  });

  it("enforces explicit Interested OR Watchlist OR Applied subscription lifecycle and deduplication", async () => {
    expect(isSubscriptionActive({ isInterested: false, isWatchlisted: false, isApplied: false })).toBe(false);
    expect(isSubscriptionActive({ isInterested: true, isWatchlisted: false, isApplied: false })).toBe(true);
    expect(isSubscriptionActive({ isInterested: false, isWatchlisted: true, isApplied: false })).toBe(true);
    expect(isSubscriptionActive({ isInterested: false, isWatchlisted: false, isApplied: true })).toBe(true);
    expect(isSubscriptionActive({ isInterested: true, isWatchlisted: true, isApplied: true })).toBe(true);

    const prisma = getPrismaClient();
    const rec = await prisma.recruitment.findFirst({
      where: { verificationStatus: "VERIFIED" },
      select: { id: true, title: true },
    });
    expect(rec).toBeTruthy();

    const suffix = Date.now();
    const userA = await prisma.user.create({
      data: {
        email: `notif_a_${suffix}@example.com`,
        name: "Candidate A",
        passwordHash: "hash",
        role: "CANDIDATE",
        profile: {
          create: {
            email: `notif_a_${suffix}@example.com`,
            fullName: "Candidate A",
            preferredExams: ["SSC", "BPSC"], // Selecting exams in profile must NOT subscribe
          },
        },
      },
      include: { profile: true },
    });

    const userB = await prisma.user.create({
      data: {
        email: `notif_b_${suffix}@example.com`,
        name: "Candidate B",
        passwordHash: "hash",
        role: "CANDIDATE",
        profile: {
          create: {
            email: `notif_b_${suffix}@example.com`,
            fullName: "Candidate B",
            preferredExams: ["SSC"],
          },
        },
      },
      include: { profile: true },
    });

    try {
      // Neither is subscribed yet despite preferredExams
      let subs = await getSubscribedCandidatesForRecruitment(rec!.id);
      expect(subs.some((s) => s.userId === userA.id)).toBe(false);
      expect(subs.some((s) => s.userId === userB.id)).toBe(false);

      // User A marks Interested AND adds to Watchlist -> only 1 effective subscription
      await prisma.userApplication.create({
        data: { userId: userA.profile!.id, recruitmentId: rec!.id, status: "INTERESTED" },
      });
      await prisma.bookmark.create({
        data: { userId: userA.profile!.id, recruitmentId: rec!.id },
      });

      subs = await getSubscribedCandidatesForRecruitment(rec!.id);
      expect(subs.filter((s) => s.userId === userA.id)).toHaveLength(1);
      expect(subs.some((s) => s.userId === userB.id)).toBe(false);

      // Unverified update must NOT create an official notification
      const unverifiedRes = await publishRecruitmentNotificationEvent({
        recruitmentId: rec!.id,
        eventType: "VACANCY_UPDATED",
        title: "Unverified update",
        message: "Should be blocked",
        sourceVerificationStatus: "ILLUSTRATIVE_DEMO",
        dedupeKey: `test-unverified-${suffix}`,
      });
      expect(unverifiedRes.created).toBe(false);
      expect(unverifiedRes.reason).toBe("UNVERIFIED_SOURCE");

      // Unchanged value must NOT create an event
      const unchangedRes = await publishRecruitmentNotificationEvent({
        recruitmentId: rec!.id,
        eventType: "VACANCY_UPDATED",
        title: "Unchanged",
        message: "Same",
        sourceVerificationStatus: "VERIFIED",
        oldValue: "100",
        newValue: "100",
      });
      expect(unchangedRes.created).toBe(false);
      expect(unchangedRes.reason).toBe("UNCHANGED_VALUE");

      // Verified update delivers ONLY to User A (not User B)
      const dedupeKey = `test-verified-${suffix}`;
      const verifiedRes = await publishRecruitmentNotificationEvent({
        recruitmentId: rec!.id,
        eventType: "APPLICATION_DEADLINE_EXTENDED",
        title: `${rec!.title} — Deadline Extended`,
        message: "Verified test extension",
        sourceUrl: "https://ssc.gov.in",
        sourceVerificationStatus: "VERIFIED",
        oldValue: "2026-07-01",
        newValue: "2026-07-15",
        dedupeKey,
      });
      expect(verifiedRes.created).toBe(true);

      const userANotifs = await prisma.candidateNotification.findMany({
        where: { userId: userA.id, eventId: verifiedRes.eventId },
      });
      const userBNotifs = await prisma.candidateNotification.findMany({
        where: { userId: userB.id, eventId: verifiedRes.eventId },
      });
      expect(userANotifs).toHaveLength(1);
      expect(userBNotifs).toHaveLength(0);

      // Duplicate event prevented
      const dupRes = await publishRecruitmentNotificationEvent({
        recruitmentId: rec!.id,
        eventType: "APPLICATION_DEADLINE_EXTENDED",
        title: `${rec!.title} — Deadline Extended`,
        message: "Duplicate",
        sourceVerificationStatus: "VERIFIED",
        dedupeKey,
      });
      expect(dupRes.created).toBe(false);
      expect(dupRes.reason).toBe("DUPLICATE_EVENT");

      // Removing Bookmark while keeping Interested retains subscription
      await prisma.bookmark.deleteMany({
        where: { userId: userA.profile!.id, recruitmentId: rec!.id },
      });
      subs = await getSubscribedCandidatesForRecruitment(rec!.id);
      expect(subs.some((s) => s.userId === userA.id)).toBe(true);

      // Removing Interested too -> inactive subscription, but historical notification preserved!
      await prisma.userApplication.deleteMany({
        where: { userId: userA.profile!.id, recruitmentId: rec!.id },
      });
      subs = await getSubscribedCandidatesForRecruitment(rec!.id);
      expect(subs.some((s) => s.userId === userA.id)).toBe(false);

      const preservedHistory = await prisma.candidateNotification.findMany({
        where: { userId: userA.id, eventId: verifiedRes.eventId },
      });
      expect(preservedHistory).toHaveLength(1);
    } finally {
      await prisma.recruitmentNotificationEvent.deleteMany({
        where: { dedupeKey: { in: [`test-verified-${suffix}`] } },
      });
      await prisma.user.deleteMany({ where: { id: { in: [userA.id, userB.id] } } });
    }
  });
});
