# ExamProfile — Target Architecture

## Target Production Architecture

1. **Database-Backed Source of Truth (PostgreSQL + Prisma):**
   - Replace in-memory `src/data/*` reads in `/api/v1/*` and Server Components with Prisma queries against PostgreSQL.
   - Retain `src/data/*` as deterministic seed scripts (`prisma/seed.ts`).
2. **Server-Side Authentication & RBAC:**
   - Wire `User` + `AdminRole` (`STUDENT`, `EDITOR`, `VERIFIER`, `SUPER_ADMIN`) using `src/lib/security.ts` PBKDF2 password hashing and HTTP-only signed session cookies (`signSessionToken` / `verifySessionToken`).
   - Remove prototype `x-examprofile-demo-user` header fallback when `NODE_ENV === "production"`.
3. **Transactional JSON CMS Pipeline:**
   - Execute `CREATE`, `UPDATE`, `PARTIAL_UPDATE`, `REPLACE_SELECTED_SECTION`, `CLONE_AND_IMPORT`, and `Rollback` inside `prisma.$transaction(...)` blocks.
   - Persist `ImportJob`, `ImportFile`, `ImportHistory`, `VerificationRecord`, and `AuditLog` in PostgreSQL.
4. **Background Monitoring & Scheduling:**
   - Move `POST /api/monitoring/check` logic into a scheduled worker/cron pipeline reading `MonitoredOfficialSource` records by frequency (`15m`, `1h`, `6h`, `24h`), persisting `SourceCheckLog`, `OfficialRecruitmentEvent`, and `NotificationVersion` diffs.
5. **Client State Hygiene:**
   - Replace `localStorage` mutations in `ExamProfileContext.tsx` with authenticated `fetch("/api/v1/me/...")` mutations and optimistic UI updates.
