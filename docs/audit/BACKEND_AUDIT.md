# ExamProfile — Backend Audit

## Route Handlers Inspected (`src/app/api/`)
- **16 Route Handlers** total:
  - `POST /api/monitoring/check` (`src/app/api/monitoring/check/route.ts`) — Real HTTP `GET` check against official domains with 8s timeout; returns `FAILED` transparently on error.
  - 10 Public Catalog `GET` routes under `/api/v1/` — Serve static `src/data/*` arrays with sliding-window rate limiting (`withRateLimit`).
  - 5 User `me` routes under `/api/v1/me/*` — Protected by `requireApiUser()` (`Bearer` token or prototype `x-examprofile-demo-user` header).

## Findings
1. **No Live Database Access:** None of the `/api/v1/*` routes query PostgreSQL yet; `POST /api/v1/me/applications`, `/watchlist`, and `/confirmations` validate payloads with Zod and return synthetic `201` responses without persisting to a server DB.
2. **No Server-Side Admin APIs:** Admin CRUD and CMS imports execute client-side in `ExamProfileContext.tsx` (`localStorage`) rather than transactional `/api/v1/admin/*` endpoints.
3. **No Background Worker:** Monitoring checks are triggered on-demand from `/admin/monitoring`; no cron/queue runner exists yet.
4. **Domain Logic Quality:** Pure TypeScript engines (`eligibilityEngine.ts`, `multiLevelEligibility.ts`, `salaryCalculator.ts`, `clashDetector.ts`, `changeDetector.ts`, `recommendationEngine.ts`, `monitoringEngine.ts`, `cms/*`) are cleanly decoupled from React and 100% unit-testable.
