import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import {
  createUserSession,
  hashPassword,
  issueEmailVerificationToken,
  normalizeEmail,
  passwordPolicySchema,
  setSessionCookie,
} from "@/lib/auth";
import { checkRateLimit, sanitizeTextInput } from "@/lib/security";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
    email: z.string().trim().email("Please enter a valid email address."),
    password: passwordPolicySchema,
    confirmPassword: z.string(),
    acceptedTerms: z.literal(true, {
      error: "You must accept the terms and privacy notice to register.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`auth:register:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
      { status: 400 }
    );
  }

  const normalizedEmail = normalizeEmail(parsed.data.email);
  const fullName = sanitizeTextInput(parsed.data.fullName);
  const prisma = getPrismaClient();

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    // Non-enumerating friendly error
    return NextResponse.json(
      { error: "Unable to complete registration with the provided details." },
      { status: 409 }
    );
  }

  const passwordHash = hashPassword(parsed.data.password);

  const user = await withDatabaseTransaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name: fullName,
        email: normalizedEmail,
        passwordHash,
        // Always assign CANDIDATE on public registration
        role: "CANDIDATE",
        accountStatus: "ACTIVE",
      },
    });

    await tx.userProfile.create({
      data: {
        userId: createdUser.id,
        fullName,
        displayName: fullName,
        email: normalizedEmail,
        completionPercentage: 25,
      },
    });

    await tx.userRoleAssignment.create({
      data: {
        userId: createdUser.id,
        role: "CANDIDATE",
        assignedBy: "SELF_REGISTRATION",
        reason: "Default role assigned on candidate registration",
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: createdUser.id,
        actorRole: "CANDIDATE",
        action: "USER_REGISTERED",
        entityType: "User",
        entityId: createdUser.id,
        detail: "New candidate account registered.",
      },
    });

    return createdUser;
  });

  const verification = await issueEmailVerificationToken(user.id, user.email);
  const session = await createUserSession(user.id, {
    ipAddress: ip,
    userAgent: req.headers.get("user-agent"),
  });
  await setSessionCookie(session.rawToken, session.expiresAt);

  return NextResponse.json(
    {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerifiedAt: user.emailVerifiedAt,
      },
      emailVerification: {
        mode: verification.delivery.mode,
        note: verification.delivery.note,
      },
    },
    { status: 201 }
  );
}
