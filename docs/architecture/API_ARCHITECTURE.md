# ExamProfile — API Architecture

## Current Endpoints (`src/app/api/`)

### Public Catalog Endpoints (`/api/v1/`)
- `GET /api/v1/organizations` — List all organisations.
- `GET /api/v1/examinations` — List examinations (optional `?category=`).
- `GET /api/v1/recruitments` — Search, filter, and paginate recruitments (`?q=`, `?category=`, `?status=`, `?page=`, `?limit=`).
- `GET /api/v1/recruitments/upcoming` — Active & upcoming cycles sorted by deadline.
- `GET /api/v1/recruitments/[id]` — Single recruitment cycle by ID or slug.
- `GET /api/v1/recruitments/[id]/posts` — Posts belonging to a cycle.
- `GET /api/v1/recruitments/[id]/vacancies` — Vacancy matrix for a cycle.
- `GET /api/v1/posts/[id]/salary` — Post-specific salary structure.
- `GET /api/v1/posts/[id]/eligibility` — Post-specific eligibility criteria.
- `GET /api/v1/posts/[id]/cutoffs` — Post-specific cutoffs.

### Authenticated User Endpoints (`/api/v1/me/`)
Protected by `requireApiUser()` (`src/lib/apiHelpers.ts`) + `withRateLimit()`:
- `GET /api/v1/me/applications`, `POST /api/v1/me/applications`
- `GET /api/v1/me/watchlist`, `POST /api/v1/me/watchlist`
- `GET /api/v1/me/eligibility`
- `GET /api/v1/me/notifications`
- `POST /api/v1/me/confirmations`

### Monitoring Endpoint
- `POST /api/monitoring/check` — Validates official domain (`isOfficialGovernmentUrl`) and performs public HTTP `GET` check.

## Gaps for Stage 2+
- Add `/api/v1/auth/*` (login, register, logout, session).
- Add `/api/v1/admin/*` routes for server-side transactional CRUD, CMS imports, rollback, and audit logs.
- Add `GET /api/v1/me/export` and `DELETE /api/v1/me/account` for data portability and deletion.
