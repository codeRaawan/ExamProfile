# EXAMPROFILE — ADMIN AUTHENTICATION SECURITY AUDIT

**Status:** Hardened (Single-Instance & PostgreSQL-Backed Account Protection Active; Multi-Instance Redis Unprovisioned)

---

## 1. Existing Vulnerabilities Found

1. **IP-Only Login Throttling:** `POST /api/auth/login` previously relied solely on an in-memory per-IP rate limit (`15` requests / 15 minutes), leaving admin accounts vulnerable to distributed/rotating-IP dictionary attacks.
2. **No Account-Level Lockout or Progressive Delay:** Repeated failed password attempts against an admin email did not trigger progressive delays or temporary account lockout.
3. **Client-Side Portal Role Check Only:** `/admin-login` previously posted to `/api/auth/login` without a `portal` flag, issuing a session briefly before the client called `/api/auth/logout` on non-admin roles.
4. **Missing Auth Audit Trail:** Successful logins, failed login attempts, account lockouts, rate-limit rejections, and logouts were not recorded in `AuditLog`.
5. **Lockout Recovery:** Password reset (`consumePasswordResetToken`) did not reset login failure counters.

---

## 2. Implemented Protections

- **Server-Side Admin Portal Enforcement (`src/app/api/auth/login/route.ts` & `src/app/admin-login/page.tsx`):**
  - `/admin-login` sends `portal: "admin"`.
  - After password verification, non-admin accounts are rejected server-side with `403 Forbidden`, no session cookie is issued, and `ADMIN_LOGIN_REJECTED_NON_ADMIN` is written to `AuditLog`.
  - Every `/admin/*` route enforces `AdminAuthGate` (`src/app/admin/layout.tsx`) and every `/api/admin/*` route independently calls `requireAdmin()` / `requireSuperAdmin()` (`src/lib/auth/rbac.ts`).
- **Generic Authentication Errors:**
  - Unrecognized emails and invalid passwords both return `401` `"Invalid email or password."` so login responses never enumerate whether an email exists.
  - Throttled and locked attempts return `429` `"Too many login attempts. Please wait a few minutes and try again."`.
- **Password Security (`src/lib/auth/password.ts`):**
  - Uses Node.js `crypto.scryptSync` with a 16-byte random salt (`scrypt$<salt>$<64-byte-hex>`) and `crypto.timingSafeEqual` verification (with legacy PBKDF2 fallback).
  - Enforces `passwordPolicySchema` (8–128 chars, uppercase, lowercase, digit).
  - Passwords and `passwordHash` are never logged or returned in API responses.
- **Auth Audit Logging (`src/lib/auth/loginSecurity.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/lib/auth/tokens.ts`):**
  - Records `ADMIN_LOGIN_SUCCESS`, `USER_LOGIN_SUCCESS`, `LOGIN_FAILED`, `ACCOUNT_LOCKED`, `LOGIN_BLOCKED_LOCKOUT`, `LOGIN_RATE_LIMITED`, `ADMIN_LOGIN_REJECTED_NON_ADMIN`, `LOGOUT`, and `PASSWORD_RESET_COMPLETED` without storing plaintext passwords, OTPs, or session tokens.

---

## 3. Rate-Limit Configuration & Distributed Behaviour

- **IP-Based Throttling:** `15` attempts per `15 minutes` per IP (`auth:login:ip:<ip>`).
- **Account-Based Throttling:** `10` attempts per `15 minutes` per normalized email (`auth:login:acct:<email>`), blocking rotating-IP attacks.
- **Distributed Adapter (`src/lib/rateLimit.ts`):**
  - `UpstashRedisRestRateLimitProvider` uses atomic Redis `INCR` + `PTTL`/`PEXPIRE` via REST pipeline when `RATE_LIMIT_BACKEND=distributed` with `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
  - **Fail-Closed Guarantee:** When `RATE_LIMIT_BACKEND=distributed` is set without Redis credentials (or when Redis is unreachable), `UnconfiguredDistributedRateLimitProvider` / `UpstashRedisRestRateLimitProvider` fails **closed** (`allowed: false`).

---

## 4. Lockout Behaviour & Concurrency Safety

- **Atomic PostgreSQL Counter (`prisma/schema.prisma`, `User.failedLoginCount` & `User.lockedUntil`):**
  - `recordFailedLoginAttempt` (`src/lib/auth/loginSecurity.ts`) executes an atomic PostgreSQL `UPDATE "User" ... RETURNING "failedLoginCount", "lockedUntil"` so concurrent login requests cannot race past the threshold.
- **Progressive Delay:** Bounded delay (`0ms` for 1st failure, `350ms`–`2000ms` for subsequent failures).
- **Temporary Lockout & Recovery:**
  - `5` consecutive failed attempts trigger a `15-minute` temporary lockout (`lockedUntil`).
  - Lockout expires automatically after 15 minutes (never permanently locking accounts against DoS) and is cleared upon successful login or password reset (`consumePasswordResetToken`).

---

## 5. Session Security (`src/lib/auth/session.ts`)

- **Cookie Flags:** `httpOnly: true`, `secure: process.env.NODE_ENV === "production"`, `sameSite: "lax"`, `path: "/"`.
- **Storage & Rotation:** Opaque 32-byte random tokens stored as SHA-256 hashes in PostgreSQL `UserSession` (7-day TTL). No authentication tokens are stored in `localStorage` or `sessionStorage`.
- **Revocation:** Sessions rotate on login (`rotateUserSession`), revoke immediately on logout (`revokeSessionById`), and all active sessions for a user are revoked on password reset (`consumePasswordResetToken`).

---

## 6. MFA Status

- **Current Status:** Administrator MFA (TOTP / WebAuthn) is **not implemented** in the current codebase (no fake MFA UI was added).
- **Production Integration Requirements:**
  1. Add `AdminMfaFactor` (encrypted TOTP secret / WebAuthn credential ID + backup code hashes) and `UserSession.mfaVerifiedAt` to `prisma/schema.prisma`.
  2. Enforce a two-step `/admin-login` challenge for `ADMIN`/`SUPER_ADMIN` accounts before granting `AdminAuthGate` or `requireAdmin()` access.
  3. Record `ADMIN_MFA_ENABLED`, `ADMIN_MFA_VERIFIED`, and `ADMIN_MFA_FAILED` in `AuditLog`.

---

## 7. Verification & Test Results

- `npx tsc --noEmit`: **0 errors**
- `npm run lint`: **0 errors** (6 warnings)
- `npm run build`: **Passed** (`100` routes)
- `npx vitest run --fileParallelism=false`: **35 test files passed, 111 tests passed** (including `src/test/adminAuthHardening.test.ts` covering concurrent atomic lockout, progressive delays, lockout expiry recovery, IP/account throttling, candidate `/admin-login` rejection, generic 401 errors, session expiry/revocation, and fail-closed/Redis distributed rate limiting)
- `npx playwright test` (against production `next start` on `http://localhost:3001`): **33 passed (33 tests)**

---

## 8. Remaining Infrastructure Blockers

- **Redis Not Provisioned:** No live Redis instance (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` or `REDIS_URL`) is currently provisioned in `.env` / `.env.local` / Docker. Until Redis is provisioned and `RATE_LIMIT_BACKEND=distributed` is enabled, IP/account rate-limit buckets remain single-instance in-memory (though PostgreSQL account lockout is shared across instances).
- **Admin MFA Absent:** Hardware/TOTP MFA should be implemented before exposing `/admin-login` on the public internet.
