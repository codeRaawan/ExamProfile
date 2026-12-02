# ExamProfile — Security Architecture

## Implemented Controls (`src/lib/security.ts` & `src/lib/apiHelpers.ts`)
- **Password Hashing:** PBKDF2-SHA256 (`100,000` iterations, 16-byte random salt, `crypto.timingSafeEqual` verification).
- **Session Tokens:** Stateless HMAC-SHA256 signed base64url tokens (`signSessionToken`, `verifySessionToken`) with expiry check.
- **Rate Limiting:** `checkRateLimit()` sliding/fixed-window limiter applied to `/api/v1/*` routes (`withRateLimit`).
- **Input Sanitization:** `sanitizeTextInput()` strips HTML tags and control characters; Zod schemas validate all API and form inputs.
- **Official Domain Enforcement:** `isOfficialGovernmentUrl()` blocks non-official third-party URLs from `/api/monitoring/check`.
- **No Sensitive Portal Credentials:** Application tracker and Mark-as-Applied forms explicitly prohibit collecting government portal passwords.

## Critical Security Gaps Identified in Stage 1
1. **In-Memory Rate Limiter:** `RATE_LIMIT_BUCKETS` in `src/lib/security.ts` is process-local; multi-instance deployments require Redis-backed rate limiting.
2. **Prototype Demo Header:** `requireApiUser()` accepts `x-examprofile-demo-user` when `NEXT_PUBLIC_PROTOTYPE_MODE !== "false"`; must be disabled unconditionally in production.
3. **Demo Admin Mode:** `/admin/*` currently relies on a client-side `settings.demoAdminMode` toggle in `localStorage` (`AdminShell.tsx`) rather than server-verified RBAC cookies.
4. **Hardcoded Fallback Signing Secret:** `getSigningSecret()` falls back to a static dev string if `AUTH_SECRET` is unset; production startup must fail-closed if `AUTH_SECRET` is missing.
