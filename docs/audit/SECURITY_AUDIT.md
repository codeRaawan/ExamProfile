# ExamProfile — Security Audit

## Findings & Risk Ratings

| # | Finding | Location | Severity | Remediation |
|---|---|---|---|---|
| 1 | Client-side `demoAdminMode` toggle gates `/admin/*` instead of server RBAC | `src/components/layout/AdminShell.tsx` | **CRITICAL** | Enforce server-side session + `AdminRole` middleware in Stage 3 |
| 2 | `x-examprofile-demo-user` header bypasses Bearer auth when prototype mode is not `"false"` | `src/lib/apiHelpers.ts:24` | **HIGH** | Disable header fallback unconditionally in production |
| 3 | Static fallback signing secret if `AUTH_SECRET` env var is unset | `src/lib/security.ts:44` | **HIGH** | Throw startup error in production if `AUTH_SECRET` is missing |
| 4 | In-memory `RATE_LIMIT_BUCKETS` map does not share state across serverless/multi-node instances | `src/lib/security.ts:3` | **MEDIUM** | Back rate limiter with Redis in production |
| 5 | Sensitive/user state stored in unencrypted `localStorage` | `src/lib/storage.ts` | **MEDIUM** | Migrate user state to PostgreSQL + HTTP-only cookies in Stage 2–3 |
| 6 | Password hashing (`hashPassword`), `verifySessionToken`, `sanitizeTextInput`, and `isOfficialGovernmentUrl` are implemented & tested | `src/lib/security.ts`, `src/lib/monitoringEngine.ts` | **PASS** | Retain and wire into `/api/v1/auth/*` |
