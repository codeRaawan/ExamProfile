# ExamProfile — Production Readiness Roadmap

**Branch:** `remediation/batch-10-seo-production-readiness`

## Implemented & Verified
- Server-side `/admin/*` session + `AdminRole` gate (`src/app/admin/layout.tsx`) and `/api/admin/*` RBAC.
- Removal of `x-examprofile-demo-user` bypass (`src/lib/apiHelpers.ts`).
- Fail-closed `AUTH_SECRET` validation (`src/lib/env.ts`, `src/lib/security.ts`).
- PostgreSQL persistence for `/api/v1/me/applications`, `/api/v1/me/watchlist`, `/api/v1/me/confirmations`, and `prisma/seed.ts`.
- Authenticated background monitoring runner (`POST /api/monitoring/cron`).
- SEO (`src/app/robots.ts`, `src/app/sitemap.ts`, `generateMetadata()`, safe JSON-LD) and security headers (`next.config.ts`).

## Awaiting Production Infrastructure / Owner Approval
- Production PostgreSQL (`?sslmode=require`), HTTPS/TLS termination, `AUTH_SECRET` (>= 32 chars), `MONITORING_CRON_SECRET` (>= 16 chars), and external cron trigger.
- Distributed `RateLimitProvider` adapter (e.g., Redis) if deploying multi-replica instances.
- Human PDF verification for `44` manual research queue items and `24` unverified historical cutoffs.


## Batch 11 Append — Infrastructure Classification
- **PostgreSQL:** `READY`
- **Backup & Recovery:** `VERIFIED` (isolated `examprofile_restore_test` restoration passed)
- **Monitoring Runner:** `READY` (atomic DB lock + stale recovery verified)
- **Redis / Cron Scheduler / Production Secrets:** `BLOCKED` (awaiting hosting infrastructure provisioning)

## Batch 11.5 Readiness Status
- Public landing page, auth-aware routing, Candidate Master Profile (10 sections), and deterministic eligibility integration verified via `tsc`, `eslint`, `next build`, 32 Vitest suites (99 tests), and 13 Playwright E2E tests.

## Batch 11.6 Readiness Status
- Mobile responsiveness verified across all 7 viewport tiers (`320x720` to `1440x900`) and official organisation/examination branding registry verified (`33/33` Vitest suites, `22/22` Playwright E2E tests).

## Batch 12 Final Verdict
- **Status:** `RELEASE CANDIDATE — APPLICATION VERIFIED, INFRASTRUCTURE BLOCKED`
- **Verified Passing:** `npm test` (`33/33` files, `104/104` tests), `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npx playwright test` (`24/24` tests), isolated DB restore.
- **Remaining Blockers Before Production Go-Live:** Redis provisioning for distributed rate limiting, external cron configuration for `/api/monitoring/cron`, and production secrets (`AUTH_SESSION_SECRET`, `MONITORING_CRON_SECRET`, managed `DATABASE_URL`).

## Batch 12.1 Status
- Account access and personalized notifications verified (`34/34` Vitest suites, `27/27` Playwright E2E tests). External cron scheduling remains pending production hosting configuration.
