import { NextRequest, NextResponse } from "next/server";
import { AdminPermission } from "@prisma/client";
import { z } from "zod";
import {
  AuthError,
  generateOpaqueToken,
  hashToken,
  normalizeEmail,
  requireSuperAdmin,
  revokeAllUserSessions,
  sendTransactionalEmail,
} from "@/lib/auth";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";

const PERMISSION_VALUES = [
  "ORGANISATION_READ",
  "ORGANISATION_MANAGE",
  "EXAMINATION_READ",
  "EXAMINATION_MANAGE",
  "RECRUITMENT_READ",
  "RECRUITMENT_MANAGE",
  "NOTIFICATION_MANAGE",
  "VACANCY_MANAGE",
  "CUTOFF_MANAGE",
  "ELIGIBILITY_MANAGE",
  "IMPORT_MANAGE",
  "VERIFICATION_APPROVE",
  "PUBLISH_RECRUITMENT",
  "ADMIN_MANAGE",
  "SYSTEM_SETTINGS_MANAGE",
  "AUDIT_LOG_READ",
] as const satisfies readonly AdminPermission[];

const adminUserActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("invite_admin"),
    email: z.string().trim().email(),
    role: z.enum(["ADMIN", "SUPER_ADMIN"]).default("ADMIN"),
    permissions: z.array(z.enum(PERMISSION_VALUES)).min(1),
    organizationId: z.string().optional().nullable(),
    examinationId: z.string().optional().nullable(),
  }),
  z.object({
    action: z.literal("assign_permissions"),
    userId: z.string().min(1),
    permissions: z.array(z.enum(PERMISSION_VALUES)).min(1),
    organizationId: z.string().optional().nullable(),
    examinationId: z.string().optional().nullable(),
  }),
  z.object({
    action: z.literal("revoke_permission"),
    assignmentId: z.string().min(1),
  }),
  z.object({
    action: z.literal("set_status"),
    userId: z.string().min(1),
    accountStatus: z.enum(["ACTIVE", "DISABLED", "SUSPENDED"]),
  }),
  z.object({
    action: z.literal("change_role"),
    userId: z.string().min(1),
    role: z.enum(["CANDIDATE", "ADMIN", "SUPER_ADMIN"]),
    reason: z.string().trim().max(200).optional(),
  }),
]);

export async function GET() {
  try {
    await requireSuperAdmin();
    const prisma = getPrismaClient();

    const [users, invitations] = await Promise.all([
      prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          accountStatus: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
          adminPermissions: {
            where: { revokedAt: null },
            select: {
              id: true,
              permission: true,
              organizationId: true,
              examinationId: true,
              assignedBy: true,
              assignedAt: true,
            },
          },
          roleHistory: {
            orderBy: { assignedAt: "desc" },
            take: 10,
          },
        },
      }),
      prisma.adminInvitation.findMany({
        where: { acceptedAt: null },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          role: true,
          permissions: true,
          organizationId: true,
          examinationId: true,
          invitedBy: true,
          expiresAt: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({ users, invitations });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load admin users." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireSuperAdmin();
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = adminUserActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid admin action payload." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.action === "invite_admin") {
      const email = normalizeEmail(data.email);
      const rawToken = generateOpaqueToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const invitation = await withDatabaseTransaction(async (tx) => {
        const inv = await tx.adminInvitation.create({
          data: {
            email,
            role: data.role,
            permissions: data.permissions,
            organizationId: data.organizationId ?? null,
            examinationId: data.examinationId ?? null,
            tokenHash,
            invitedBy: actor.id,
            expiresAt,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: "ADMIN_INVITED",
            entityType: "AdminInvitation",
            entityId: inv.id,
            detail: `Invited ${email} as ${data.role} with ${data.permissions.length} permission(s).`,
          },
        });
        return inv;
      });

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const delivery = await sendTransactionalEmail({
        to: email,
        subject: "ExamProfile Administrator Invitation",
        text: `You have been invited as ${data.role}. Accept link: ${appUrl}/register?invite=${encodeURIComponent(rawToken)}`,
        category: "ADMIN_INVITATION",
        devActionUrl: `${appUrl}/register?invite=${encodeURIComponent(rawToken)}`,
      });

      return NextResponse.json({
        ok: true,
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
        },
        deliveryMode: delivery.mode,
      });
    }

    if (data.action === "assign_permissions") {
      await withDatabaseTransaction(async (tx) => {
        for (const permission of data.permissions) {
          await tx.adminPermissionAssignment.create({
            data: {
              userId: data.userId,
              permission,
              organizationId: data.organizationId ?? null,
              examinationId: data.examinationId ?? null,
              assignedBy: actor.id,
            },
          });
        }
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: "ADMIN_PERMISSIONS_ASSIGNED",
            entityType: "User",
            entityId: data.userId,
            detail: `Granted permissions: ${data.permissions.join(", ")}.`,
          },
        });
      });
      return NextResponse.json({ ok: true });
    }

    if (data.action === "revoke_permission") {
      await withDatabaseTransaction(async (tx) => {
        const updated = await tx.adminPermissionAssignment.update({
          where: { id: data.assignmentId },
          data: { revokedAt: new Date() },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: "ADMIN_PERMISSION_REVOKED",
            entityType: "User",
            entityId: updated.userId,
            detail: `Revoked permission ${updated.permission}.`,
          },
        });
      });
      return NextResponse.json({ ok: true });
    }

    if (data.action === "set_status") {
      await withDatabaseTransaction(async (tx) => {
        await tx.user.update({
          where: { id: data.userId },
          data: { accountStatus: data.accountStatus },
        });
        if (data.accountStatus !== "ACTIVE") {
          await tx.userSession.updateMany({
            where: { userId: data.userId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: "ACCOUNT_STATUS_CHANGED",
            entityType: "User",
            entityId: data.userId,
            detail: `Account status changed to ${data.accountStatus}.`,
          },
        });
      });
      return NextResponse.json({ ok: true });
    }

    if (data.action === "change_role") {
      await withDatabaseTransaction(async (tx) => {
        await tx.user.update({
          where: { id: data.userId },
          data: { role: data.role },
        });
        await tx.userRoleAssignment.updateMany({
          where: { userId: data.userId, revokedAt: null },
          data: { revokedAt: new Date(), revokedBy: actor.id },
        });
        await tx.userRoleAssignment.create({
          data: {
            userId: data.userId,
            role: data.role,
            assignedBy: actor.id,
            reason: data.reason ?? "Updated by SUPER_ADMIN",
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: "USER_ROLE_CHANGED",
            entityType: "User",
            entityId: data.userId,
            detail: `Role changed to ${data.role}.`,
          },
        });
      });
      // Invalidate affected sessions on role change
      await revokeAllUserSessions(data.userId);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to process admin user action." }, { status: 500 });
  }
}
