import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getPrismaClient, withDatabaseTransaction } from "../src/lib/db/prisma";
import { hashPassword, normalizeEmail, passwordPolicySchema } from "../src/lib/auth/password";

function assertDevelopmentOnly() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("SECURITY BLOCK: Development account provisioning cannot run in production.");
  }
}

function generateStrongDevPassword(): string {
  const token = crypto.randomBytes(8).toString("hex");
  return `EpDev#${token}9a`;
}

function upsertEnvLocal(entries: Record<string, string>) {
  const envLocalPath = path.join(process.cwd(), ".env.local");
  const existing = fs.existsSync(envLocalPath)
    ? fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/)
    : [];
  const filtered = existing.filter((line) => {
    const key = line.split("=")[0]?.trim();
    return key && !(key in entries);
  });
  for (const [k, v] of Object.entries(entries)) {
    filtered.push(`${k}=${v}`);
  }
  fs.writeFileSync(envLocalPath, filtered.join("\n") + "\n", "utf8");
}

async function main() {
  assertDevelopmentOnly();
  const prisma = getPrismaClient();

  const adminEmail = normalizeEmail(
    process.env.DEV_ADMIN_EMAIL || "admin.dev@examprofile.in"
  );
  const adminPassword =
    process.env.DEV_ADMIN_PASSWORD || generateStrongDevPassword();

  const candidateEmail = normalizeEmail(
    process.env.DEV_CANDIDATE_EMAIL || "demo.candidate@examprofile.in"
  );
  const candidatePassword =
    process.env.DEV_CANDIDATE_PASSWORD || generateStrongDevPassword();

  for (const [label, pwd] of [
    ["Admin", adminPassword],
    ["Demo Candidate", candidatePassword],
  ] as const) {
    const parsed = passwordPolicySchema.safeParse(pwd);
    if (!parsed.success) {
      throw new Error(`${label} password failed policy: ${parsed.error.issues[0]?.message}`);
    }
  }

  const now = new Date();
  const adminHash = hashPassword(adminPassword);
  const candidateHash = hashPassword(candidatePassword);

  const result = await withDatabaseTransaction(async (tx) => {
    // 1. Provision or update Dev Admin (SUPER_ADMIN)
    const adminUser = await tx.user.upsert({
      where: { email: adminEmail },
      create: {
        name: "Dev Super Admin",
        email: adminEmail,
        passwordHash: adminHash,
        role: "SUPER_ADMIN",
        accountStatus: "ACTIVE",
        emailVerifiedAt: now,
      },
      update: {
        passwordHash: adminHash,
        role: "SUPER_ADMIN",
        accountStatus: "ACTIVE",
        emailVerifiedAt: now,
      },
    });

    await tx.userRoleAssignment.upsert({
      where: { id: `role-${adminUser.id}` },
      create: {
        id: `role-${adminUser.id}`,
        userId: adminUser.id,
        role: "SUPER_ADMIN",
        assignedBy: "DEV_PROVISION",
        reason: "Local development Admin account",
      },
      update: {
        role: "SUPER_ADMIN",
      },
    });

    await tx.userProfile.upsert({
      where: { userId: adminUser.id },
      create: {
        userId: adminUser.id,
        email: adminUser.email,
        fullName: "Dev Super Admin",
        displayName: "Dev Admin",
      },
      update: {
        fullName: "Dev Super Admin",
      },
    });

    // 2. Provision or update Demo Candidate (CANDIDATE) with realistic Master Profile
    const candUser = await tx.user.upsert({
      where: { email: candidateEmail },
      create: {
        name: "Aarav Kumar (Demo Candidate)",
        email: candidateEmail,
        passwordHash: candidateHash,
        role: "CANDIDATE",
        accountStatus: "ACTIVE",
        emailVerifiedAt: now,
      },
      update: {
        passwordHash: candidateHash,
        role: "CANDIDATE",
        accountStatus: "ACTIVE",
        emailVerifiedAt: now,
      },
    });

    await tx.userRoleAssignment.upsert({
      where: { id: `role-${candUser.id}` },
      create: {
        id: `role-${candUser.id}`,
        userId: candUser.id,
        role: "CANDIDATE",
        assignedBy: "DEV_PROVISION",
        reason: "Local development Demo Candidate account",
      },
      update: {
        role: "CANDIDATE",
      },
    });

    const candProfile = await tx.userProfile.upsert({
      where: { userId: candUser.id },
      create: {
        userId: candUser.id,
        email: candUser.email,
        fullName: "Aarav Kumar",
        displayName: "Aarav",
        dateOfBirth: new Date("2000-05-14"),
        category: "OBC",
        gender: "Male",
        domicileState: "Bihar",
        nationality: "Indian",
        highestQualification: "GRADUATE",
        degree: "B.Tech Computer Science",
        university: "NIT Patna",
        educationStatus: "COMPLETED",
        passingYear: 2022,
        qualificationCompletionDate: new Date("2022-06-30"),
        preferredExams: ["SSC", "BPSC", "RAILWAY"],
        preferredStates: ["Bihar", "All India"],
        hasCccCertificate: true,
        completionPercentage: 100,
      },
      update: {
        fullName: "Aarav Kumar",
        dateOfBirth: new Date("2000-05-14"),
        category: "OBC",
        gender: "Male",
        domicileState: "Bihar",
        highestQualification: "GRADUATE",
        degree: "B.Tech Computer Science",
        university: "NIT Patna",
        educationStatus: "COMPLETED",
        passingYear: 2022,
        qualificationCompletionDate: new Date("2022-06-30"),
        preferredExams: ["SSC", "BPSC", "RAILWAY"],
        preferredStates: ["Bihar", "All India"],
        hasCccCertificate: true,
        completionPercentage: 100,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: "DEV_PROVISION",
        actorRole: "SYSTEM",
        action: "DEV_ACCOUNTS_PROVISIONED",
        entityType: "User",
        entityId: adminUser.id,
        detail: `Provisioned local development accounts: ${adminEmail} (SUPER_ADMIN) and ${candidateEmail} (CANDIDATE).`,
      },
    });

    return { adminUser, candUser, candProfile };
  });

  upsertEnvLocal({
    DEV_ADMIN_EMAIL: adminEmail,
    DEV_ADMIN_PASSWORD: adminPassword,
    DEV_CANDIDATE_EMAIL: candidateEmail,
    DEV_CANDIDATE_PASSWORD: candidatePassword,
  });

  console.log(
    JSON.stringify(
      {
        status: "PROVISIONED",
        admin: {
          id: result.adminUser.id,
          email: adminEmail,
          role: result.adminUser.role,
          password: adminPassword,
        },
        demoCandidate: {
          id: result.candUser.id,
          profileId: result.candProfile.id,
          email: candidateEmail,
          role: result.candUser.role,
          password: candidatePassword,
        },
        storedIn: ".env.local (gitignored)",
      },
      null,
      2
    )
  );
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error("Provisioning failed:", err instanceof Error ? err.message : err);
  await getPrismaClient().$disconnect();
  process.exit(1);
});
