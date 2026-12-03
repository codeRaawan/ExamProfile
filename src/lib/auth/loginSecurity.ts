import { UserRoleType } from "@prisma/client";
import { getPrismaClient } from "@/lib/db/prisma";

export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const ACCOUNT_LOCKOUT_DURATION_MS = 15 * 60_000; // 15 minutes
export const IP_LOGIN_LIMIT = 15;
export const IP_LOGIN_WINDOW_MS = 15 * 60_000;
export const ACCOUNT_LOGIN_LIMIT = 10;
export const ACCOUNT_LOGIN_WINDOW_MS = 15 * 60_000;

export function computeProgressiveDelayMs(failedCount: number): number {
  if (failedCount < 2) return 0;
  return Math.min(2000, (failedCount - 1) * 350);
}

export function sleepMs(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isAccountLocked(lockedUntil: Date | null | undefined, now = new Date()): boolean {
  return Boolean(lockedUntil && lockedUntil.getTime() > now.getTime());
}

/**
 * Atomically increments failedLoginCount in PostgreSQL so concurrent requests
 * cannot race past MAX_FAILED_LOGIN_ATTEMPTS.
 */
export async function recordFailedLoginAttempt(userId: string): Promise<{
  failedLoginCount: number;
  lockedUntil: Date | null;
  newlyLocked: boolean;
}> {
  const prisma = getPrismaClient();
  const lockUntilDate = new Date(Date.now() + ACCOUNT_LOCKOUT_DURATION_MS);

  const rows = await prisma.$queryRaw<
    Array<{ failedLoginCount: number; lockedUntil: Date | null }>
  >`
    UPDATE "User"
    SET
      "failedLoginCount" = CASE
        WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" <= NOW() THEN 1
        ELSE "failedLoginCount" + 1
      END,
      "lockedUntil" = CASE
        WHEN (
          CASE
            WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" <= NOW() THEN 1
            ELSE "failedLoginCount" + 1
          END
        ) >= ${MAX_FAILED_LOGIN_ATTEMPTS} THEN ${lockUntilDate}
        WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" <= NOW() THEN NULL
        ELSE "lockedUntil"
      END,
      "updatedAt" = NOW()
    WHERE "id" = ${userId}
    RETURNING "failedLoginCount", "lockedUntil"
  `;

  const row = rows[0] ?? { failedLoginCount: 1, lockedUntil: null };
  return {
    failedLoginCount: row.failedLoginCount,
    lockedUntil: row.lockedUntil,
    newlyLocked: row.failedLoginCount === MAX_FAILED_LOGIN_ATTEMPTS,
  };
}

export async function resetLoginFailureState(userId: string): Promise<void> {
  const prisma = getPrismaClient();
  await prisma.user.update({
    where: { id: userId },
    data: {
      failedLoginCount: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    },
  });
}

export async function writeAuthAuditLog(params: {
  actorId: string;
  actorRole: UserRoleType | "SYSTEM";
  action: string;
  entityId: string;
  detail: string;
}): Promise<void> {
  try {
    const prisma = getPrismaClient();
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        actorRole: params.actorRole,
        action: params.action,
        entityType: "User",
        entityId: params.entityId,
        detail: params.detail,
      },
    });
  } catch {
    // Audit logging must not leak secrets or crash auth responses on transient failures
  }
}
