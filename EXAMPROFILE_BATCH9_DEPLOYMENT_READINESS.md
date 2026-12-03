# ExamProfile — Batch 9 Deployment Readiness Assessment

**Branch:** `integration/examprofile-p0-p8-release-candidate`  
**Target Environment:** Production Node.js + PostgreSQL (No deployment executed in Batch 9)

---

## 1. Production Configuration Checklist

- **Environment Variables:**
  - `DATABASE_URL`: PostgreSQL connection string with SSL (`?sslmode=require`) in production.
  - `SESSION_SECRET` / auth signing secrets: Strong random 32+ byte secret managed via platform secret manager (never committed to Git).
  - `NEXT_PUBLIC_APP_URL`: Canonical HTTPS domain for links and metadata.
- **PostgreSQL Production & Migrations:**
  - Run `npx prisma migrate deploy` (never `migrate dev`) during release cutover.
  - Current migrations: `6` verified migrations in `prisma/migrations`.
- **Backup & Restore:**
  - Pre-release backup verified (`examprofile_pre_batch9.sql`, `2,863,652` bytes via `pg_dump`).
  - Restore procedure: `psql "$DATABASE_URL" < examprofile_pre_batch9.sql` on a clean target DB before rolling back application containers.
- **HTTPS, Domain & Security Headers:**
  - Terminate TLS 1.2/1.3 at reverse proxy / CDN (HTTPS enforced, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).
  - `httpOnly`, `sameSite: "lax"`, `secure` cookies enabled automatically when `NODE_ENV === "production"`.
- **Logging, Health Checks & Rollback:**
  - Monitor HTTP 5xx rates, PostgreSQL connection pool health, and `AuditLog` anomalies.
  - Health check endpoint: verify `/` and `/api/v1/recruitments` return `200 OK`.
  - Rollback procedure: redeploy previous immutable container/build artifact (`integration/examprofile-p0-p7-release-candidate` or `f4110ab`) and restore DB backup if a forward migration was applied.
- **Build Artifact Verification:**
  - `npm run build` (`Next.js 16.4.6 Turbopack`) verified cleanly with `90` static/partial-prerendered routes.
