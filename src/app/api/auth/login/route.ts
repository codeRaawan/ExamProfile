import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  ACCOUNT_LOGIN_LIMIT,
  ACCOUNT_LOGIN_WINDOW_MS,
  IP_LOGIN_LIMIT,
  IP_LOGIN_WINDOW_MS,
  computeProgressiveDelayMs,
  getSessionFromCookies,
  isAccountLocked,
  normalizeEmail,
  recordFailedLoginAttempt,
  resetLoginFailureState,
  rotateUserSession,
  setSessionCookie,
  sleepMs,
  verifyPassword,
  writeAuthAuditLog,
} from "@/lib/auth";
import { consumeRateLimitAsync } from "@/lib/rateLimit";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required.").max(128),
  portal: z.enum(["candidate", "admin"]).optional().default("candidate"),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipRl = await consumeRateLimitAsync(`auth:login:ip:${ip}`, IP_LOGIN_LIMIT, IP_LOGIN_WINDOW_MS);
  if (!ipRl.allowed) {
    await writeAuthAuditLog({
      actorId: "anonymous",
      actorRole: "SYSTEM",
      action: "LOGIN_RATE_LIMITED",
      entityId: `ip:${ip}`,
      detail: ipRl.error
        ? `Login blocked by fail-closed distributed rate limiter (${ipRl.error}).`
        : `IP login rate limit exceeded from ${ip}.`,
    });
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid login credentials." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const portal = parsed.data.portal;

  // Account-based rate limit (protects against distributed/rotating-IP brute-force)
  const acctRl = await consumeRateLimitAsync(
    `auth:login:acct:${email}`,
    ACCOUNT_LOGIN_LIMIT,
    ACCOUNT_LOGIN_WINDOW_MS
  );
  if (!acctRl.allowed) {
    await writeAuthAuditLog({
      actorId: "anonymous",
      actorRole: "SYSTEM",
      action: "LOGIN_RATE_LIMITED",
      entityId: `acct:${email}`,
      detail: `Account-based login throttle triggered for ${portal} portal from ${ip}.`,
    });
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { email } });

  if (user && isAccountLocked(user.lockedUntil)) {
    await writeAuthAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "LOGIN_BLOCKED_LOCKOUT",
      entityId: user.id,
      detail: `Blocked login attempt during active temporary lockout from ${ip} (${portal} portal).`,
    });
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    if (user) {
      const failure = await recordFailedLoginAttempt(user.id);
      await sleepMs(computeProgressiveDelayMs(failure.failedLoginCount));
      await writeAuthAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: failure.newlyLocked ? "ACCOUNT_LOCKED" : "LOGIN_FAILED",
        entityId: user.id,
        detail: failure.newlyLocked
          ? `Account temporarily locked for 15 minutes after ${failure.failedLoginCount} failed login attempts from ${ip} (${portal} portal).`
          : `Failed login attempt #${failure.failedLoginCount} from ${ip} (${portal} portal).`,
      });
      if (failure.lockedUntil && failure.lockedUntil.getTime() > Date.now()) {
        return NextResponse.json(
          { error: "Too many login attempts. Please wait a few minutes and try again." },
          { status: 429 }
        );
      }
    } else {
      await writeAuthAuditLog({
        actorId: "anonymous",
        actorRole: "SYSTEM",
        action: "LOGIN_FAILED",
        entityId: "unknown",
        detail: `Failed login attempt for unrecognized account from ${ip} (${portal} portal).`,
      });
    }
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  if (user.accountStatus !== "ACTIVE" || user.deletedAt !== null) {
    return NextResponse.json(
      { error: "This account is currently disabled or unavailable." },
      { status: 403 }
    );
  }

  if (portal === "admin" && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    await writeAuthAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "ADMIN_LOGIN_REJECTED_NON_ADMIN",
      entityId: user.id,
      detail: `Non-admin account rejected on /admin-login from ${ip}.`,
    });
    return NextResponse.json(
      { error: "Administrator role required for admin access." },
      { status: 403 }
    );
  }

  const existingSession = await getSessionFromCookies().catch(() => null);
  const session = await rotateUserSession(existingSession?.sessionId ?? null, user.id, {
    ipAddress: ip,
    userAgent: req.headers.get("user-agent"),
  });

  await resetLoginFailureState(user.id);
  await setSessionCookie(session.rawToken, session.expiresAt);

  await writeAuthAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: user.role === "ADMIN" || user.role === "SUPER_ADMIN" ? "ADMIN_LOGIN_SUCCESS" : "USER_LOGIN_SUCCESS",
    entityId: user.id,
    detail: `Authenticated via ${portal} portal from ${ip}.`,
  });

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerifiedAt: user.emailVerifiedAt,
    },
  });
}
