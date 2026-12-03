# ExamProfile — Batch 12 Production Deployment Readiness Checklist
*(Preparation only — not deployed)*

| Area | Item | Status | Notes / Action Required |
|---|---|---|---|
| Runtime | Node.js 20+ / Next.js 16.4.6 (`npm run build`, `npm run start`) | **READY** | Build verified clean (`99` routes). |
| Database | Managed PostgreSQL + `npx prisma migrate deploy` | **PENDING_CONFIGURATION** | Provision managed PostgreSQL, set `DATABASE_URL` & `DIRECT_URL`, run `prisma migrate deploy`. |
| Auth Secrets | `AUTH_SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_PROTOTYPE_MODE=false` | **PENDING_CONFIGURATION** | Set cryptographically random secrets in hosting secrets manager. |
| HTTPS & Cookies | TLS termination + `Secure` `httpOnly` `SameSite=Lax` cookies | **READY (Code)** / **PENDING_CONFIGURATION (DNS/TLS)** | Configure custom domain, DNS, and HTTPS certificate. |
| Redis | Distributed rate limiting (`src/lib/rateLimit.ts`) | **BLOCKED** | Provision Upstash/Redis and wire distributed provider before multi-instance scaling. |
| External Cron | Scheduled trigger for `/api/monitoring/cron` + `MONITORING_CRON_SECRET` | **PENDING_CONFIGURATION** | Configure GitHub Actions / Cloud Scheduler / Vercel Cron with bearer secret. |
| Storage | Branding uploads (`public/branding/uploads/`) | **PENDING_CONFIGURATION** | Use persistent volume or S3/R2 object storage if deploying to ephemeral containers. |
| Backups | Automated daily `pg_dump` / RDS snapshots + isolated restore test | **READY (Verified Locally)** / **PENDING_CONFIGURATION (Prod)** | Enable automated daily snapshots on production PostgreSQL. |
| Logging & Alerts | Structured error monitoring & 5xx alerting | **PENDING_CONFIGURATION** | Attach hosting log drain / Sentry / uptime monitor. |
| Rollback | Git tag rollback + pre-deploy DB snapshot restore | **READY (Documented)** | Take snapshot before `prisma migrate deploy`; revert container/release on failure. |
| Post-Deploy Smoke | Hit `/`, `/jobs`, `/api/v1/recruitments`, `/login`, `/admin` (401 check) | **READY (Playwright Suite)** | Run smoke subset against staging/prod URL after deploy. |
