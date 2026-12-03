# ExamProfile — Production Deployment Runbook

**Status:** Pre-Deployment Runbook (No deployment executed in Batch 10)

---

## A. Implemented & Verified
- **Runtime:** Node.js `v26.13.0`, npm `10.9.0`, `package-lock.json` committed.
- **Build & Start:** `npm run build` (`Next.js 16.4.6 Turbopack`, `90` routes) -> `npm run start`.
- **Database Migrations:** `6` Prisma migrations in `prisma/migrations`; deploy via `npx prisma migrate deploy`.
- **Security Headers:** Configured in `next.config.ts` (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, conditional `HSTS`).
- **SEO Infrastructure:** `src/app/robots.ts`, `src/app/sitemap.ts`, `generateMetadata()` + safe JSON-LD on `/jobs/[slug]`, `noindex` on `/admin/**`.
- **Backup & Restore:** `pg_dump` verified (`examprofile_pre_batch10.sql`, `2,879,708` bytes); restore via `psql "$DATABASE_URL" < backup.sql`.
- **Health Check:** `GET /` and `GET /api/v1/recruitments` return `200 OK`.

## B. Requires Deployment Infrastructure
- Managed PostgreSQL instance with TLS (`?sslmode=require`) and automated daily snapshots.
- HTTPS reverse proxy / CDN with valid TLS certificate and production domain DNS pointing to `NEXT_PUBLIC_APP_URL`.
- Production secrets (`DATABASE_URL`, 32+ char `AUTH_SECRET`, `NEXT_PUBLIC_PROTOTYPE_MODE="false"`).
- Centralized log aggregation & error monitoring (HTTP 5xx, DB pool errors).

## C. Requires Explicit Owner Approval
- Distributed rate-limit backend (e.g., Redis/Upstash) if deploying multiple horizontal replicas (`RATE_LIMIT_BACKEND=distributed`).
- Completing the remaining `44` PDF-bound manual verification queue items and `24` unverified historical cutoffs.

## D. Rollback & Smoke Tests
- **Rollback:** Redeploy previous release artifact and restore pre-migration `pg_dump` snapshot if schema changed.
- **Post-Deploy Smoke:** Verify `GET /robots.txt` (`200`), `GET /sitemap.xml` (`200`), `GET /jobs/ssc-cgl-2026` (`200` + canonical tag), and `GET /api/admin/manual-queue` unauthenticated (`401`).
