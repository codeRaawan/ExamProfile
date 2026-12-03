# Batch 10 — Environment & Security Hardening Report

**Branch:** `remediation/batch-10-seo-production-readiness`  
**Status:** `IMPLEMENTED AND TESTED`

---

## 1. Environment Validation (`src/lib/env.ts` & `.env.example`)

- **Required in Production:** `DATABASE_URL`, `NEXT_PUBLIC_APP_URL` (rejects `localhost`/`127.0.0.1`), `AUTH_SECRET` (>= 32 chars, rejects `DEV_FALLBACK_AUTH_SECRET`).
- **Development / Optional:** `DIRECT_URL`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `NEXT_PUBLIC_PROTOTYPE_MODE` (flagged if `"true"` in production), `RATE_LIMIT_BACKEND` (`"memory"` | `"distributed"`), `SMTP_*`, `BOOTSTRAP_SUPER_ADMIN_*`, `ADMIN_EMAIL_ALLOWLIST`.
- **Fallback Protection:** `src/lib/security.ts` `getSigningSecret()` throws in `NODE_ENV === "production"` if `AUTH_SECRET` is missing, < 32 chars, or equal to the dev fallback.
- **Secret Safety:** Validation errors never echo secret values.

## 2. Security Headers (`next.config.ts`)

Configured on all routes (`/(.*)`):
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
  - *CSP Exception Note:* `'unsafe-inline'` and `'unsafe-eval'` are retained for Next.js App Router hydration and Tailwind/inline style compatibility; verified in Playwright Chromium with zero broken UI.
- `Strict-Transport-Security`: Enabled conditionally only when `NODE_ENV === "production"` and `NEXT_PUBLIC_APP_URL` starts with `https://`.

## 3. Error Handling (`src/lib/apiError.ts`)

- `handleApiError` maps `AuthError` and `DatabaseError` to their structured status codes and returns a generic `"Internal server error."` (`500`) for unexpected exceptions without leaking stack traces, SQL queries, or credentials.
