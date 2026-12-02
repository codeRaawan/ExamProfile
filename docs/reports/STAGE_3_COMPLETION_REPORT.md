# ExamProfile — Stage 3 Completion Report
## Authentication, RBAC, User Foundation & Candidate Profile

**Date:** 2026-12-02 22:32 IST  
**Branch:** `stage-3/auth-rbac-user-foundation` (branched from Stage 2 `ada72e8`)  
**Pre-Stage 3 Backup:** `d:\pro\backups\ExamProfile_pre_stage3_20261202_222437.zip` (`2,014,687` bytes, `176` entries)  
**Status:** **COMPLETED** (Stage 4 not started)

---

## 1. Authentication Strategy

ExamProfile Stage 3 uses **database-backed opaque server-side sessions** (`UserSession` in PostgreSQL via Prisma `6.19.3`) with `HttpOnly`, `SameSite=Lax`, `Secure`-in-production cookies (`examprofile_session`):
- Supports instant per-session revocation, logout-all-devices, session rotation on login/password change, and automatic invalidation on password reset or role change.
- Passwords are hashed using Node `crypto.scryptSync` (`scrypt$<salt>$<hash>`) with 16-byte random salts and verified via `crypto.timingSafeEqual` (with legacy PBKDF2 read compatibility).
- Raw verification and password-reset tokens are never stored in PostgreSQL; only SHA-256 `tokenHash` digests are persisted.
- Transactional emails use a configurable adapter ([`src/lib/auth/email.ts`](file:///d:/pro/ExamProfile/src/lib/auth/email.ts)) with a local development outbox when no SMTP provider is configured.

---

## 2. Database Schema & Migration

- **Migration:** [`prisma/migrations/20261202165555_stage3_auth_rbac_user_foundation/migration.sql`](file:///d:/pro/ExamProfile/prisma/migrations/20261202165555_stage3_auth_rbac_user_foundation/migration.sql) applied cleanly to `examprofile_dev`.
- **Extended Models:** `User` (`UserRoleType`, `AccountStatus`, `emailVerifiedAt`, `lastLoginAt`, `deletedAt`) and `UserProfile` (linked via optional `userId` preserving existing demo seed data, plus education & preference fields).
- **New Models:** `UserSession`, `PasswordResetToken`, `EmailVerificationToken`, `UserRoleAssignment`, `AdminPermissionAssignment`, `AdminInvitation`, `AccountDeletionRequest`.

---

## 3. RBAC, Authorization & Bootstrap

- Centralized server-side guards in [`src/lib/auth/rbac.ts`](file:///d:/pro/ExamProfile/src/lib/auth/rbac.ts): `getCurrentUser()`, `requireAuthenticatedUser()`, `requireCandidate()`, `requireAdmin()`, `requireSuperAdmin()`, `hasPermission()`, `requirePermission()`, `canManageOrganisation()`, `canAccessRecruitment()`.
- Resource-scoped permissions (`AdminPermissionAssignment`) support `organizationId` and `examinationId` scoping (e.g., an `ADMIN` scoped to `org-bpsc` cannot manage `org-ssc`).
- Controlled `SUPER_ADMIN` bootstrap in [`scripts/bootstrap-super-admin.ts`](file:///d:/pro/ExamProfile/scripts/bootstrap-super-admin.ts) (`npm run db:bootstrap-admin`) using `BOOTSTRAP_SUPER_ADMIN_EMAIL` and `BOOTSTRAP_SUPER_ADMIN_PASSWORD` environment variables (no hardcoded credentials).

---

## 4. API Routes & UI Pages Implemented

- **Auth APIs:** `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/auth/verify-email`
- **Candidate Profile & Settings APIs:** `/api/profile`, `/api/settings/account`, `/api/settings/sessions`
- **Admin User Management API:** `/api/admin/users` (`SUPER_ADMIN`-only)
- **UI Pages:** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/settings/security`, `/settings/privacy`, plus account links on `/settings`. Existing `localStorage` demo workflows remain intact.

---

## 5. Known Limitations

- Production SMTP delivery is not configured (`EMAIL_PROVIDER` / `SMTP_HOST`); verification and reset messages use the local development outbox in non-production environments.
- Existing candidate dashboard/application pages continue to read demo `localStorage` data until Stage 4+ full workspace database wiring.
