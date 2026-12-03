# ExamProfile — Production Deployment Runbook

## A. Implemented & Verified
- Node.js `v26.13.0`, npm `10.9.0`, `npm run build` -> `npm run start`.
- `6` Prisma migrations (`npx prisma migrate deploy`).
- Server-side `/admin/*` `AdminAuthGate`, `/api/admin/*` RBAC, `/api/v1/me/*` PostgreSQL persistence.
- `POST /api/monitoring/cron` with PostgreSQL atomic lock & `MONITORING_CRON_SECRET`.
- Security headers (`next.config.ts`), SEO (`robots.ts`, `sitemap.ts`, `generateMetadata()`), and verified `pg_dump`/`psql` backup & restore.

## B. Implemented, Awaiting Infrastructure
- Production PostgreSQL (`?sslmode=require`), HTTPS reverse proxy, DNS for `NEXT_PUBLIC_APP_URL`.
- External cron scheduler calling `POST /api/monitoring/cron` every 15–60 minutes with `Authorization: Bearer $MONITORING_CRON_SECRET`.

## C. Requires Manual Configuration / Owner Approval
- Provision `AUTH_SECRET` (>= 32 chars), `MONITORING_CRON_SECRET` (>= 16 chars), `NEXT_PUBLIC_PROTOTYPE_MODE="false"`.
- Approve & configure Redis adapter for `RateLimitProvider` if scaling to multiple replicas.
- Complete human PDF verification for `44` manual queue items and `24` unverified historical cutoffs.

## D. Rollback & Smoke Tests
- **Rollback:** Redeploy previous build artifact and restore `pg_dump` backup (`psql "$DATABASE_URL" < backup.sql`).
- **Smoke:** `GET /robots.txt` (`200`), `GET /sitemap.xml` (`200`), `GET /jobs/ssc-cgl-2026` (`200`), `GET /api/v1/me/applications` unauthenticated (`401`).
