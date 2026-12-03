# ExamProfile — Batch 12 Database & Infrastructure Readiness

## 1. PostgreSQL Integrity & Isolated Restore Verification (Verified Facts)
- **Schema & Migrations:** `npx prisma validate` and `npx prisma migrate status` confirm `8` migrations applied (`batch11_6_branding_registry` latest), zero drift, and foreign key / `onDelete: Restrict` / unique constraints enforced (`src/test/databaseFoundation.test.ts` 6/6).
- **Backup Command:** `docker exec examprofile-postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /tmp/backup.sql'`
- **Isolated Restore Test Executed:** Restored `examprofile_pre_batch12.sql` (`1,558,052` bytes) into separate database `examprofile_restore_test` with `psql -v ON_ERROR_STOP=1`:
  - `Organization`: `11` rows
  - `Examination`: `22` rows
  - `Recruitment`: `23` rows
  - `BrandingAsset`: `11` rows
  - Dropped `examprofile_restore_test` cleanly afterward (`examprofile_dev` untouched).

## 2. Infrastructure Status Matrix (Honest Assessment)
| Component | Status | Verified Details |
|---|---|---|
| PostgreSQL | **READY** (Dev/Local) / **PENDING_CONFIGURATION** (Prod Managed DB) | Local PostgreSQL 16 healthy; production `DATABASE_URL` & `DIRECT_URL` required at deploy time. |
| Redis (Distributed Rate Limit) | **BLOCKED / PENDING_CONFIGURATION** | `src/lib/rateLimit.ts` uses `InMemoryRateLimitProvider`; `UnconfiguredDistributedRateLimitProvider` active when Redis is absent. Multi-instance production requires Redis provisioning. |
| Authentication Secrets | **PENDING_CONFIGURATION** | Production `AUTH_SESSION_SECRET` must be provisioned in hosting environment (not stored in `.env` repo). |
| Monitoring Endpoint & Lock | **READY (Code)** / **PENDING_CONFIGURATION (Cron)** | `/api/monitoring/cron` enforces `MONITORING_CRON_SECRET` and DB lock (`src/test/phase4MonitoringAndHardening.test.ts` 2/2); external cron scheduler must be configured in production. |
| Backups & Restore | **READY (Procedure Verified)** | `pg_dump` + isolated `psql` restore verified; automated production backup schedule required on hosting/RDS. |
| File / Branding Storage | **READY** | 10 verified local assets in `public/branding/orgs/`; `/api/admin/branding/upload` writes to `public/branding/uploads/` (ephemeral local disk — move to S3/R2 if deploying to stateless serverless). |
