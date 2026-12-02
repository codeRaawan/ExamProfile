# DRPE Publishing Workflow

Lifecycle: `DRAFT -> PENDING_REVIEW -> VERIFIED -> PUBLISHED` (with `CORRECTION_REQUIRED` / `ARCHIVED`).
- Invalid JSON configurations are blocked from publication.
- `submit_review` requires `RECRUITMENT_MANAGE`, `verify` requires `VERIFICATION_APPROVE`, `publish` & `rollback` require `PUBLISH_RECRUITMENT` (or `SUPER_ADMIN`).
- Every state change writes a `VerificationRecord` and `AuditLog`.
