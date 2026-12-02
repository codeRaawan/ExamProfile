# Organisation Permissions & RBAC

- **Permissions:** `ORGANISATION_READ`, `ORGANISATION_MANAGE`
- **SUPER_ADMIN:** Full read, create, update, archive, reactivate, and safe delete across all organisations.
- **ADMIN:** Scoped via `AdminPermissionAssignment(organizationId)`. Can read/update/archive only assigned organisations; cannot modify unassigned organisations or bypass scope via request IDs.
- **CANDIDATE:** Zero administrative mutation access; public read access only to active, non-archived organisations via `/api/organisations`.
