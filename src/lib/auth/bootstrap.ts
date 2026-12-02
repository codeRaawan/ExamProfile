import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { hashPassword, normalizeEmail, passwordPolicySchema } from "./password";

export async function bootstrapSuperAdminFromEnv(params?: {
  email?: string;
  password?: string;
  name?: string;
}) {
  const rawEmail = params?.email ?? process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL;
  const rawPassword = params?.password ?? process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD;
  const name = (params?.name ?? process.env.BOOTSTRAP_SUPER_ADMIN_NAME ?? "Platform Super Admin").trim();

  if (!rawEmail || !rawPassword) {
    throw new Error(
      "BOOTSTRAP_SUPER_ADMIN_EMAIL and BOOTSTRAP_SUPER_ADMIN_PASSWORD must be provided via environment variables."
    );
  }

  const parsedPassword = passwordPolicySchema.safeParse(rawPassword);
  if (!parsedPassword.success) {
    throw new Error(parsedPassword.error.issues[0]?.message ?? "Bootstrap password does not meet policy.");
  }

  const email = normalizeEmail(rawEmail);
  const prisma = getPrismaClient();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { created: false, userId: existing.id, email: existing.email, role: existing.role };
  }

  const passwordHash = hashPassword(parsedPassword.data);
  const now = new Date();

  const created = await withDatabaseTransaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "SUPER_ADMIN",
        accountStatus: "ACTIVE",
        emailVerifiedAt: now,
      },
    });
    await tx.userRoleAssignment.create({
      data: {
        userId: user.id,
        role: "SUPER_ADMIN",
        assignedBy: "SYSTEM_BOOTSTRAP",
        reason: "Controlled initial SUPER_ADMIN bootstrap",
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: "SYSTEM_BOOTSTRAP",
        actorRole: "SYSTEM",
        action: "SUPER_ADMIN_BOOTSTRAPPED",
        entityType: "User",
        entityId: user.id,
        detail: `Initial SUPER_ADMIN account provisioned for ${email}.`,
      },
    });
    return user;
  });

  return { created: true, userId: created.id, email: created.email, role: created.role };
}
