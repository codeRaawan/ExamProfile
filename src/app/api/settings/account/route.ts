import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AuthError,
  clearSessionCookie,
  hashPassword,
  issueEmailVerificationToken,
  normalizeEmail,
  passwordPolicySchema,
  requireAuthenticatedUser,
  revokeAllUserSessions,
  rotateUserSession,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { sanitizeTextInput } from "@/lib/security";

const accountPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_display_name"),
    displayName: z.string().trim().min(2).max(80),
  }),
  z.object({
    action: z.literal("change_email"),
    newEmail: z.string().trim().email("Please enter a valid email address."),
    currentPassword: z.string().min(1, "Current password is required."),
  }),
  z.object({
    action: z.literal("change_password"),
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string(),
  }),
  z.object({
    action: z.literal("update_notifications"),
    emailAlerts: z.boolean(),
    deadlineReminders: z.boolean(),
    officialNoticeAlerts: z.boolean(),
  }),
]);

const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE MY ACCOUNT"),
  reason: z.string().trim().max(300).optional(),
});

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const prisma = getPrismaClient();

    const [dbUser, profile, sessions, deletionRequests] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          accountStatus: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
        },
      }),
      prisma.userProfile.findUnique({
        where: { userId: user.id },
        select: {
          displayName: true,
          notificationPreferences: true,
          preferredLanguage: true,
          timezone: true,
        },
      }),
      prisma.userSession.findMany({
        where: {
          userId: user.id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { lastActiveAt: "desc" },
        select: {
          id: true,
          ipAddress: true,
          userAgent: true,
          lastActiveAt: true,
          createdAt: true,
          expiresAt: true,
        },
      }),
      prisma.accountDeletionRequest.findMany({
        where: { userId: user.id },
        orderBy: { requestedAt: "desc" },
        take: 3,
      }),
    ]);

    return NextResponse.json({
      account: dbUser,
      profile,
      sessions: sessions.map((s) => ({
        ...s,
        isCurrent: s.id === user.sessionId,
      })),
      deletionRequests,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load account settings." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuthenticatedUser();
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = accountPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid account settings update." },
        { status: 400 }
      );
    }

    const prisma = getPrismaClient();
    const data = parsed.data;

    if (data.action === "update_display_name") {
      const displayName = sanitizeTextInput(data.displayName);
      await withDatabaseTransaction(async (tx) => {
        await tx.user.update({ where: { id: user.id }, data: { name: displayName } });
        await tx.userProfile.updateMany({ where: { userId: user.id }, data: { displayName } });
      });
      return NextResponse.json({ ok: true, displayName });
    }

    if (data.action === "update_notifications") {
      await prisma.userProfile.updateMany({
        where: { userId: user.id },
        data: {
          notificationPreferences: {
            emailAlerts: data.emailAlerts,
            deadlineReminders: data.deadlineReminders,
            officialNoticeAlerts: data.officialNoticeAlerts,
          },
        },
      });
      return NextResponse.json({ ok: true });
    }

    const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

    if (data.action === "change_email") {
      if (!verifyPassword(data.currentPassword, dbUser.passwordHash)) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
      }
      const nextEmail = normalizeEmail(data.newEmail);
      const conflict = await prisma.user.findUnique({ where: { email: nextEmail } });
      if (conflict && conflict.id !== user.id) {
        return NextResponse.json({ error: "Unable to switch to that email address." }, { status: 409 });
      }

      await withDatabaseTransaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: { email: nextEmail, emailVerifiedAt: null },
        });
        await tx.userProfile.updateMany({
          where: { userId: user.id },
          data: { email: nextEmail },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "ACCOUNT_EMAIL_CHANGED",
            entityType: "User",
            entityId: user.id,
            detail: "Email address updated; re-verification required.",
          },
        });
      });

      const verify = await issueEmailVerificationToken(user.id, nextEmail);
      return NextResponse.json({
        ok: true,
        email: nextEmail,
        emailVerifiedAt: null,
        deliveryMode: verify.delivery.mode,
      });
    }

    if (data.action === "change_password") {
      if (data.newPassword !== data.confirmPassword) {
        return NextResponse.json({ error: "New passwords do not match." }, { status: 400 });
      }
      if (!verifyPassword(data.currentPassword, dbUser.passwordHash)) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
      }

      const nextHash = hashPassword(data.newPassword);
      await withDatabaseTransaction(async (tx) => {
        await tx.user.update({ where: { id: user.id }, data: { passwordHash: nextHash } });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "ACCOUNT_PASSWORD_CHANGED",
            entityType: "User",
            entityId: user.id,
            detail: "Password updated; revoking prior sessions.",
          },
        });
      });

      await revokeAllUserSessions(user.id);
      const rotated = await rotateUserSession(null, user.id, {
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local",
        userAgent: req.headers.get("user-agent"),
      });
      await setSessionCookie(rotated.rawToken, rotated.expiresAt);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to update account settings." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuthenticatedUser();
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please type "DELETE MY ACCOUNT" to confirm account deletion.' },
        { status: 400 }
      );
    }

    const now = new Date();
    await withDatabaseTransaction(async (tx) => {
      // Controlled deletion/anonymization preserving audit & recruitment integrity
      await tx.accountDeletionRequest.create({
        data: {
          userId: user.id,
          reason: parsed.data.reason ? sanitizeTextInput(parsed.data.reason) : null,
          status: "COMPLETED_ANONYMIZED",
          processedAt: now,
        },
      });
      await tx.user.update({
        where: { id: user.id },
        data: {
          accountStatus: "DELETED",
          deletedAt: now,
          name: "Deleted Account",
          email: `deleted-${user.id}@anonymized.examprofile.invalid`,
        },
      });
      await tx.userSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorRole: user.role,
          action: "ACCOUNT_DELETED_ANONYMIZED",
          entityType: "User",
          entityId: user.id,
          detail: "Account deactivated and anonymized per retention policy.",
        },
      });
    });

    await clearSessionCookie();
    return NextResponse.json({ ok: true, status: "DELETED" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to process account deletion." }, { status: 500 });
  }
}
