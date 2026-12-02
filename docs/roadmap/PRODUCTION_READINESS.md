# ExamProfile — Production Readiness Checklist

- [ ] **Database:** PostgreSQL provisioned; `prisma migrate deploy` and `prisma db seed` executed.
- [ ] **Auth & RBAC:** `/login` and `/register` active; `x-examprofile-demo-user` disabled; `Demo Admin Mode` replaced by server `AdminRole` checks.
- [ ] **Secrets:** `AUTH_SECRET` and `DATABASE_URL` required at startup (fail-closed if missing).
- [ ] **Rate Limiting:** Redis-backed rate limiter replacing in-memory `RATE_LIMIT_BUCKETS`.
- [ ] **Monitoring Worker:** Background scheduler running `MonitoredOfficialSource` checks on `15m`/`1h`/`6h`/`24h` intervals.
- [ ] **Backups & Retention:** Automated daily `pg_dump` backups + user data export/deletion endpoints tested.
- [x] **TypeScript, Lint & Build:** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (55 routes), `npm test` (38/38 passed).
