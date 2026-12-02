// @vitest-environment node
import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  bootstrapSuperAdminFromEnv,
  canManageOrganisation,
  clearDevEmailOutbox,
  consumeEmailVerificationToken,
  consumePasswordResetToken,
  createUserSession,
  getDevEmailOutbox,
  hashPassword,
  hashToken,
  hasPermission,
  issueEmailVerificationToken,
  issuePasswordResetToken,
  normalizeEmail,
  passwordPolicySchema,
  resolveSessionToken,
  revokeAllUserSessions,
  rotateUserSession,
  verifyPassword,
} from "@/lib/auth";

const TEST_TAG = `stage3-${Date.now()}`;
const prisma = getPrismaClient();

describe("Stage 3 Auth, RBAC, User Foundation & Candidate Profile", () => {
  const createdUserIds: string[] = [];

  afterAll(async () => {
    clearDevEmailOutbox();
    if (createdUserIds.length > 0) {
      await prisma.accountDeletionRequest.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.userProfile.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("enforces password policy, scrypt hashing, and email normalization", () => {
    expect(normalizeEmail("  Aspirant.Test@Example.COM ")).toBe("aspirant.test@example.com");
    expect(passwordPolicySchema.safeParse("weak").success).toBe(false);
    expect(passwordPolicySchema.safeParse("StrongPass123").success).toBe(true);

    const hashed = hashPassword("StrongPass123");
    expect(hashed.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("StrongPass123", hashed)).toBe(true);
    expect(verifyPassword("WrongPass123", hashed)).toBe(false);
  });

  it("registers candidate, verifies email via hashed one-time token, and rotates/revokes sessions", async () => {
    clearDevEmailOutbox();
    const email = `${TEST_TAG}-cand@examprofile.test`;
    const user = await prisma.user.create({
      data: {
        name: "Stage 3 Candidate",
        email,
        passwordHash: hashPassword("Candidate123"),
        role: "CANDIDATE",
        accountStatus: "ACTIVE",
      },
    });
    createdUserIds.push(user.id);

    await issueEmailVerificationToken(user.id, email);
    const outbox = getDevEmailOutbox();
    const verifyMsg = outbox.find((m) => m.to === email && m.category === "EMAIL_VERIFICATION");
    expect(verifyMsg?.devActionUrl).toBeTruthy();

    const rawToken = new URL(verifyMsg!.devActionUrl!).searchParams.get("token")!;
    // Ensure raw token is not stored in DB
    const dbToken = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash: hashToken(rawToken) },
    });
    expect(dbToken).not.toBeNull();
    expect(dbToken?.tokenHash).not.toBe(rawToken);

    const firstVerify = await consumeEmailVerificationToken(rawToken);
    expect(firstVerify.ok).toBe(true);

    // Single-use: second attempt must fail
    const reuseVerify = await consumeEmailVerificationToken(rawToken);
    expect(reuseVerify.ok).toBe(false);
    expect(reuseVerify.reason).toBe("ALREADY_USED");

    // Session creation & rotation
    const s1 = await createUserSession(user.id, { ipAddress: "127.0.0.1", userAgent: "vitest" });
    const resolved1 = await resolveSessionToken(s1.rawToken);
    expect(resolved1?.id).toBe(user.id);
    expect(resolved1?.role).toBe("CANDIDATE");

    const s2 = await rotateUserSession(s1.sessionId, user.id);
    expect(await resolveSessionToken(s1.rawToken)).toBeNull();
    expect((await resolveSessionToken(s2.rawToken))?.sessionId).toBe(s2.sessionId);

    // Password reset revokes all active sessions
    await issuePasswordResetToken(email);
    const resetMsg = getDevEmailOutbox().find(
      (m) => m.to === email && m.category === "PASSWORD_RESET"
    );
    const resetToken = new URL(resetMsg!.devActionUrl!).searchParams.get("token")!;
    const resetResult = await consumePasswordResetToken(resetToken, "NewStrongPass99");
    expect(resetResult.ok).toBe(true);
    expect(await resolveSessionToken(s2.rawToken)).toBeNull();

    const updatedUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(verifyPassword("NewStrongPass99", updatedUser.passwordHash)).toBe(true);
  });

  it("enforces RBAC, organisation-scoped admin permissions, and SUPER_ADMIN bootstrap", async () => {
    const adminEmail = `${TEST_TAG}-bpsc-admin@examprofile.test`;
    const admin = await prisma.user.create({
      data: {
        name: "BPSC Scoped Admin",
        email: adminEmail,
        passwordHash: hashPassword("AdminPass123"),
        role: "ADMIN",
        accountStatus: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
    });
    createdUserIds.push(admin.id);

    await prisma.adminPermissionAssignment.create({
      data: {
        userId: admin.id,
        permission: "ORGANISATION_MANAGE",
        organizationId: "org-bpsc",
        assignedBy: "SYSTEM_TEST",
      },
    });

    const session = await createUserSession(admin.id);
    const authAdmin = (await resolveSessionToken(session.rawToken))!;

    expect(canManageOrganisation(authAdmin, "org-bpsc")).toBe(true);
    expect(canManageOrganisation(authAdmin, "org-ssc")).toBe(false);
    expect(hasPermission(authAdmin, "ADMIN_MANAGE")).toBe(false);

    // Controlled SUPER_ADMIN bootstrap
    const superEmail = `${TEST_TAG}-super@examprofile.test`;
    const bootstrapped = await bootstrapSuperAdminFromEnv({
      email: superEmail,
      password: "SuperAdmin999",
      name: "Bootstrap Super Admin",
    });
    expect(bootstrapped.created).toBe(true);
    expect(bootstrapped.role).toBe("SUPER_ADMIN");
    createdUserIds.push(bootstrapped.userId);

    const superSession = await createUserSession(bootstrapped.userId);
    const authSuper = (await resolveSessionToken(superSession.rawToken))!;
    expect(canManageOrganisation(authSuper, "org-ssc")).toBe(true);
    expect(hasPermission(authSuper, "ADMIN_MANAGE")).toBe(true);

    await revokeAllUserSessions(admin.id);
    await revokeAllUserSessions(bootstrapped.userId);
  });
});
