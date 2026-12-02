# Organisation API Reference

## Admin Endpoints (RBAC Enforced)
- `GET /api/admin/organisations` — Paginated search, filter (`type`, `status`, `verificationStatus`), and sort.
- `POST /api/admin/organisations` — Create organisation with Zod validation & duplicate detection.
- `GET /api/admin/organisations/[id]` — Fetch detail, examination counts, recruitment count, and audit logs.
- `PATCH /api/admin/organisations/[id]` — Update organisation (enforces `canManageOrganisation`).
- `POST /api/admin/organisations/[id]/archive` — Archive organisation without deleting children.
- `POST /api/admin/organisations/[id]/reactivate` — Reactivate archived organisation.
- `DELETE /api/admin/organisations/[id]` — `SUPER_ADMIN`-only safe delete (blocked if examinations exist).

## Public Read Endpoints (Active, Non-Archived Only)
- `GET /api/organisations`
- `GET /api/organisations/[slug]`
