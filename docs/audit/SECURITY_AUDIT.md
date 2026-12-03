# ExamProfile — Security Audit Status

**Branch:** `remediation/batch-10-seo-production-readiness`  
**Status:** `REMEDIATED WITH INFRASTRUCTURE LIMITATIONS`

| Finding | Original Problem & Root Cause | Fix Implemented | Classification |
| --- | --- | --- | --- |
| 1. Fake Admin Auth (`CRITICAL`) | `AdminShell.tsx` relied on client-side `Demo Admin Mode` toggle; `/admin/*` lacked a server-side layout gate. | Added server-side `<AdminAuthGate>` in `src/app/admin/layout.tsx` (`getSessionFromCookies()` + `ADMIN`/`SUPER_ADMIN` check) and removed `Demo Admin Mode` from `AdminShell.tsx`. | Fully implemented and tested |
| 2. Header Auth Bypass (`HIGH`) | `requireApiUser()` in `src/lib/apiHelpers.ts` accepted `x-examprofile-demo-user` when `NEXT_PUBLIC_PROTOTYPE_MODE !== "false"`. | Removed `x-examprofile-demo-user` completely; `requireApiUser()` now validates only signed Bearer tokens or HTTP-only session cookies. | Fully implemented and tested |
| 3. Hardcoded Secret (`HIGH`) | `getSigningSecret()` in `src/lib/security.ts` used a dev fallback string. | Production (`NODE_ENV=production`) now fails closed if `AUTH_SECRET` is missing, < 32 chars, or equal to dev fallback. | Fully implemented and tested |
| 6. In-Memory Rate Limiting (`MEDIUM`) | `RATE_LIMIT_BUCKETS` in `src/lib/security.ts` was single-instance in-memory. | Abstracted behind `RateLimitProvider` (`src/lib/rateLimit.ts`) with fail-closed `UnconfiguredDistributedRateLimitProvider` when `RATE_LIMIT_BACKEND=distributed`. | Implemented but awaiting infrastructure |


## Batch 11 Append — E2E & Infrastructure Verification
- Verified full `/register` -> `httpOnly` cookie -> `/admin` RBAC block -> logout -> `/login` E2E flow in Chromium (`e2e/batch11-auth-and-rbac-e2e.spec.ts`).
- Verified zero tokens/passwords in `localStorage` or `sessionStorage`.
- Redis remains `BLOCKED` (awaiting infrastructure); `RateLimitProvider` fail-closed behavior verified.

## Batch 11.5 Update
- Removed Demo Admin Mode toggle from `/settings` and all demo login credentials from public pages.
- Added `src/middleware.ts`, `CandidateAuthGate`, and `isSafeRedirectPath()` open-redirect validation for `/login?next=...`.
- Enforced `Cache-Control: no-store, no-cache, must-revalidate, private` on protected routes and `/api/profile`.

## Batch 11.6 Update
- `/api/admin/branding` and `/api/admin/branding/upload` enforce `requireAdmin()` RBAC, SSRF-safe URL validation (`isSafeBrandingAssetPathOrUrl`), magic-byte verification, and SVG script rejection.
- `AppShell` hides `/admin` navigation from non-admin users in both desktop sidebar and mobile More Drawer.

## Batch 12 Security Audit Summary
- Verified session cookie security, open-redirect protection, server-side RBAC on `/api/admin/*`, candidate ownership isolation on `/api/profile`, and zero exposed demo credentials.
- Documented Redis distributed rate-limiting and production secret provisioning as mandatory pre-deploy configuration items.

## Batch 12.1 Update
- `scripts/provision-dev-accounts.ts` blocks execution in `NODE_ENV === "production"` and never commits plaintext credentials.
- `/api/v1/me/notifications` and `/api/v1/me/notifications/[id]` enforce session-derived `userId` ownership and `no-store` caching.
