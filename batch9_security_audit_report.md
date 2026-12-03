# Batch 9 — Security & DRPE Integrity Audit Report

**Branch:** `integration/examprofile-p0-p8-release-candidate`  
**Audit Scope:** Admin APIs, Auth/Session, RBAC & Org Isolation, DRPE Schema & 13 Component Renderers, XSS/HTML Safety, Rate Limiting, AuditLog

---

## 1. Security Controls Verified

- **Authentication & Session Cookies (`src/lib/auth/session.ts`):**
  - Opaque 32-byte tokens stored as SHA-256 hashes in PostgreSQL (`UserSession`).
  - Cookies configured with `httpOnly: true`, `sameSite: "lax"`, and `secure` in production.
  - Session rotation & revocation supported via `/api/settings/sessions` and `/api/auth/logout`.
- **Rate Limiting (`src/lib/security`):**
  - Applied to `/api/auth/login` (`15/15m`), `/api/auth/register` (`10/15m`), `/api/auth/reset-password` (`10/15m`), `/api/auth/forgot-password` (`8/15m`), and `/api/auth/verify-email` (`3/15m`).
- **RBAC & Organisation-Level Isolation:**
  - All `/api/admin/**` and `/api/monitoring/check` endpoints enforce `requireAdmin()` or `requireSuperAdmin()`.
  - Resource-scoped permissions (`hasPermission(user, perm, { organizationId, examinationId })`) enforce cross-organisation isolation on DRPE profiles, DRPE imports, manual verification queue, recruitments, examinations, and organisations.
- **XSS & Unsafe HTML / URL Protection:**
  - Zero occurrences of `dangerouslySetInnerHTML`, `.innerHTML`, `eval(`, or `new Function` across `src/`.
  - `drpeSchema.ts` validates all text fields against script/iframe/event-handler payloads (`containsUnsafePayload`) and validates URLs via `safeUrlSchema` (`http:`/`https:`/safe relative `/`).
  - **Batch 9 Hardening Applied (`src/features/recruitment-profile/components/registry.tsx`):** Added defense-in-depth `isSafeUrl()` checks and `rel="noopener noreferrer"` on `post_list`, `notice`, and `document_list` links inside `DrpeComponentRenderer` so even unvalidated payloads cannot render `javascript:` links.

## 2. Known Non-Critical Limitations

- Rate limiting uses an in-memory store (`checkRateLimit`), which is single-instance; for multi-replica production deployments, backing it with Redis is recommended.
- `drpe/overview` and `monitoring` GET routes check `requireAdmin()` globally without per-org filtering on overview summary counts (non-destructive read-only admin telemetry).
