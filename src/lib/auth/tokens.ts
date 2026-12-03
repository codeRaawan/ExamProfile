import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { sendTransactionalEmail } from "./email";
import { generateOpaqueToken, hashPassword, hashToken, normalizeEmail } from "./password";

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes

export async function issueEmailVerificationToken(userId: string, rawEmail: string) {
  const prisma = getPrismaClient();
  const email = normalizeEmail(rawEmail);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS);

  await prisma.emailVerificationToken.create({
    data: {
      userId,
      email,
      tokenHash,
      expiresAt,
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;

  const delivery = await sendTransactionalEmail({
    to: email,
    subject: "Verify your ExamProfile email address",
    text: `Confirm your ExamProfile email address by opening: ${verifyUrl}`,
    category: "EMAIL_VERIFICATION",
    devActionUrl: verifyUrl,
  });

  return { delivery, expiresAt };
}

export async function consumeEmailVerificationToken(rawToken: string): Promise<{
  ok: boolean;
  reason?: "INVALID" | "EXPIRED" | "ALREADY_USED" | "ALREADY_VERIFIED";
  email?: string;
}> {
  const prisma = getPrismaClient();
  const tokenHash = hashToken(rawToken.trim());

  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!record) return { ok: false, reason: "INVALID" };
  if (record.usedAt) return { ok: false, reason: "ALREADY_USED" };
  if (record.expiresAt.getTime() <= Date.now()) return { ok: false, reason: "EXPIRED" };
  if (record.user.emailVerifiedAt && record.user.email === record.email) {
    return { ok: false, reason: "ALREADY_VERIFIED", email: record.email };
  }

  const now = new Date();
  await withDatabaseTransaction(async (tx) => {
    await tx.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    });
    await tx.user.update({
      where: { id: record.userId },
      data: {
        email: record.email,
        emailVerifiedAt: now,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: record.userId,
        actorRole: record.user.role,
        action: "EMAIL_VERIFIED",
        entityType: "User",
        entityId: record.userId,
        detail: "Email address verified via single-use verification token.",
      },
    });
  });

  return { ok: true, email: record.email };
}

export async function issuePasswordResetToken(rawEmail: string) {
  const prisma = getPrismaClient();
  const email = normalizeEmail(rawEmail);
  const user = await prisma.user.findUnique({ where: { email } });

  // Never reveal whether an email exists
  if (!user || user.deletedAt !== null || user.accountStatus === "DISABLED") {
    return {
      accepted: true,
      delivery: {
        dispatched: false,
        mode: "local-dev-outbox" as const,
        note: "If an account exists for that email, reset instructions have been processed.",
      },
    };
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  const delivery = await sendTransactionalEmail({
    to: email,
    subject: "Reset your ExamProfile password",
    text: `Reset your ExamProfile password using this single-use link (valid 30 minutes): ${resetUrl}`,
    category: "PASSWORD_RESET",
    devActionUrl: resetUrl,
  });

  return { accepted: true, delivery };
}

export async function consumePasswordResetToken(
  rawToken: string,
  newPassword: string
): Promise<{
  ok: boolean;
  reason?: "INVALID" | "EXPIRED" | "ALREADY_USED";
}> {
  const prisma = getPrismaClient();
  const tokenHash = hashToken(rawToken.trim());

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!record) return { ok: false, reason: "INVALID" };
  if (record.usedAt) return { ok: false, reason: "ALREADY_USED" };
  if (record.expiresAt.getTime() <= Date.now()) return { ok: false, reason: "EXPIRED" };

  const now = new Date();
  const nextPasswordHash = hashPassword(newPassword);

  await withDatabaseTransaction(async (tx) => {
    await tx.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    });
    await tx.user.update({
      where: { id: record.userId },
      data: {
        passwordHash: nextPasswordHash,
        failedLoginCount: 0,
        lockedUntil: null,
      },
    });
    // Revoke all active sessions on password reset
    await tx.userSession.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.auditLog.create({
      data: {
        actorId: record.userId,
        actorRole: record.user.role,
        action: "PASSWORD_RESET_COMPLETED",
        entityType: "User",
        entityId: record.userId,
        detail: "Password updated via single-use reset token; all active sessions revoked.",
      },
    });
  });

  return { ok: true };
}
