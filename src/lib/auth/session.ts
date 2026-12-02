import { cookies } from "next/headers";
import { AdminPermission, AccountStatus, UserRoleType } from "@prisma/client";
import { getPrismaClient } from "@/lib/db/prisma";
import { generateOpaqueToken, hashToken } from "./password";

export const SESSION_COOKIE_NAME = "examprofile_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AuthenticatedPermissionScope {
  permission: AdminPermission;
  organizationId: string | null;
  examinationId: string | null;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRoleType;
  accountStatus: AccountStatus;
  emailVerifiedAt: Date | null;
  sessionId: string;
  permissions: AuthenticatedPermissionScope[];
}

export async function createUserSession(
  userId: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
): Promise<{ rawToken: string; expiresAt: Date; sessionId: string }> {
  const prisma = getPrismaClient();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const session = await prisma.userSession.create({
    data: {
      userId,
      tokenHash,
      ipAddress: meta?.ipAddress ?? null,
      userAgent: meta?.userAgent ?? null,
      expiresAt,
    },
  });

  return { rawToken, expiresAt, sessionId: session.id };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

export async function resolveSessionToken(rawToken: string): Promise<AuthenticatedUser | null> {
  if (!rawToken) return null;
  const prisma = getPrismaClient();
  const tokenHash = hashToken(rawToken);

  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          adminPermissions: {
            where: { revokedAt: null },
            select: {
              permission: true,
              organizationId: true,
              examinationId: true,
            },
          },
        },
      },
    },
  });

  if (!session) return null;
  if (session.revokedAt !== null) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;
  if (session.user.accountStatus !== "ACTIVE" || session.user.deletedAt !== null) {
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
    accountStatus: session.user.accountStatus,
    emailVerifiedAt: session.user.emailVerifiedAt,
    sessionId: session.id,
    permissions: session.user.adminPermissions,
  };
}

export async function getSessionFromCookies(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;
  return resolveSessionToken(rawToken);
}

export async function revokeSessionById(sessionId: string, userId?: string): Promise<void> {
  const prisma = getPrismaClient();
  await prisma.userSession.updateMany({
    where: {
      id: sessionId,
      ...(userId ? { userId } : {}),
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: string): Promise<number> {
  const prisma = getPrismaClient();
  const result = await prisma.userSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

export async function rotateUserSession(
  oldSessionId: string | null,
  userId: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
): Promise<{ rawToken: string; expiresAt: Date; sessionId: string }> {
  if (oldSessionId) {
    await revokeSessionById(oldSessionId, userId);
  }
  return createUserSession(userId, meta);
}
