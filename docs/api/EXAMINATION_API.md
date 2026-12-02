# Examination API Reference

## Admin Endpoints (RBAC Enforced)
- `GET /api/admin/examinations` — Paginated search, filter (`organizationId`, `category`, `status`, `verificationStatus`), and sort.
- `POST /api/admin/examinations` — Create examination under an active parent organisation (enforces `EXAMINATION_MANAGE` on target `organizationId`).
- `GET /api/admin/examinations/[id]` — Fetch examination detail, parent organisation, recruitment cycles, and audit logs.
- `PATCH /api/admin/examinations/[id]` — Update metadata (parent reassignment restricted to `SUPER_ADMIN` with confirmation).
- `POST /api/admin/examinations/[id]/archive` — Archive examination.
- `POST /api/admin/examinations/[id]/reactivate` — Reactivate archived examination.

## Public Read Endpoints (Active, Non-Archived Only)
- `GET /api/examinations`
- `GET /api/examinations/[slug]`
