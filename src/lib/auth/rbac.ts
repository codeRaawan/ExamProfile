import { AdminPermission, UserRoleType } from "@prisma/client";
import { AuthenticatedUser, getSessionFromCookies } from "./session";

export class AuthError extends Error {
  public readonly statusCode: number;
  public readonly code: "UNAUTHENTICATED" | "FORBIDDEN";

  constructor(code: "UNAUTHENTICATED" | "FORBIDDEN", message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.statusCode = code === "UNAUTHENTICATED" ? 401 : 403;
  }
}

export interface ResourceScope {
  organizationId?: string | null;
  examinationId?: string | null;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    return await getSessionFromCookies();
  } catch {
    return null;
  }
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getSessionFromCookies();
  if (!user) {
    throw new AuthError("UNAUTHENTICATED", "Authentication is required.");
  }
  return user;
}

export async function requireCandidate(): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();
  const allowed: UserRoleType[] = ["CANDIDATE", "ADMIN", "SUPER_ADMIN"];
  if (!allowed.includes(user.role)) {
    throw new AuthError("FORBIDDEN", "Candidate access is required.");
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    throw new AuthError("FORBIDDEN", "Administrator privileges are required.");
  }
  return user;
}

export async function requireSuperAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();
  if (user.role !== "SUPER_ADMIN") {
    throw new AuthError("FORBIDDEN", "Super Administrator privileges are required.");
  }
  return user;
}

export function hasPermission(
  user: AuthenticatedUser,
  permission: AdminPermission,
  scope?: ResourceScope
): boolean {
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role !== "ADMIN") return false;

  return user.permissions.some((grant) => {
    if (grant.permission !== permission) return false;
    // Global grant (no org/exam restriction)
    if (!grant.organizationId && !grant.examinationId) return true;
    // Examination-scoped grant
    if (grant.examinationId) {
      return Boolean(scope?.examinationId && grant.examinationId === scope.examinationId);
    }
    // Organisation-scoped grant
    if (grant.organizationId) {
      return Boolean(scope?.organizationId && grant.organizationId === scope.organizationId);
    }
    return false;
  });
}

export async function requirePermission(
  permission: AdminPermission,
  scope?: ResourceScope
): Promise<AuthenticatedUser> {
  const user = await requireAdmin();
  if (!hasPermission(user, permission, scope)) {
    throw new AuthError("FORBIDDEN", `Missing required permission: ${permission}`);
  }
  return user;
}

export function canManageOrganisation(user: AuthenticatedUser, organizationId: string): boolean {
  return hasPermission(user, "ORGANISATION_MANAGE", { organizationId });
}

export function canAccessRecruitment(
  user: AuthenticatedUser,
  recruitment: { organizationId?: string | null; examinationId?: string | null; isPublished?: boolean }
): boolean {
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role === "ADMIN") {
    return (
      hasPermission(user, "RECRUITMENT_MANAGE", {
        organizationId: recruitment.organizationId,
        examinationId: recruitment.examinationId,
      }) ||
      hasPermission(user, "RECRUITMENT_READ", {
        organizationId: recruitment.organizationId,
        examinationId: recruitment.examinationId,
      })
    );
  }
  return recruitment.isPublished !== false;
}
