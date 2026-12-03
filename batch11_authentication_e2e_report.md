# Batch 11 — Authentication & Authorization E2E Report

**Branch:** `remediation/batch-11-integration-infrastructure`  
**Specs:** `e2e/batch11-auth-and-rbac-e2e.spec.ts`, `e2e/admin-manual-queue.spec.ts`, `src/test/authRbacStage3.test.ts`, `src/test/phase1SecurityRemediation.test.ts`

---

## 1. Verified Lifecycle & Security Guarantees

- **Registration & Login (`/register`, `/login`):**
  - New candidate registration persists `User` + `UserProfile` + `UserSession` in PostgreSQL with PBKDF2-SHA256 salted password hashes.
  - Duplicate email registration is rejected cleanly.
  - Invalid password login returns generic `Invalid email or password.` without user enumeration.
  - Logout revokes session and clears cookie.
- **Cookie & Storage Security:**
  - `examprofile_session` cookie verified `httpOnly: true`, `sameSite: "lax"`, `secure: true` in production.
  - Zero passwords or session tokens appear in `localStorage` or `sessionStorage`.
- **Admin RBAC & Ownership Isolation:**
  - Unauthenticated `/admin` renders server-side `Authentication is required` (`AdminAuthGate`).
  - Ordinary `CANDIDATE` user visiting `/admin` renders server-side `Admin authorization is required`.
  - `x-examprofile-demo-user` header rejected (`401`) in `requireApiUser()`.
  - Cross-user isolation verified in `phase2PostgresUserApi.test.ts`.
