# Organisation Management

## Overview
ExamProfile manages recruiting bodies (`Organization` in Prisma) via PostgreSQL-backed CRUD, search, filtering, pagination, duplicate detection, archival, reactivation, and safe dependency-checked deletion.

## Admin UI
- `/admin/organizations` (with `/admin/organisations` redirecting here): paginated table, debounced search (name, shortName, slug, type), filters (type, active/draft/archived, verification), sorting, and 6-group creation form.
- `/admin/organizations/[id]`: full metadata editing, unsaved-change indicator, associated examinations list, and activity audit log.

## Archival & Deletion Policy
- Archiving sets `isArchived = true`, `isActive = false`, `archivedAt = now()` while preserving all linked examinations and recruitment cycles.
- Deletion (`safeDeleteOrganisation`) is blocked whenever dependent examinations exist (`409 DB_FOREIGN_KEY_VIOLATION`).
