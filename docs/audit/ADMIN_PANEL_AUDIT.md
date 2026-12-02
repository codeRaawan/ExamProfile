# ExamProfile — Admin Panel Audit

## Current Navigation (`src/components/layout/AdminShell.tsx`)
Restructured to 11 primary modules:
1. Dashboard (`/admin`)
2. Organisations (`/admin/organizations`)
3. Examinations (`/admin/exams`)
4. Recruitment Management (`/admin/recruitments` & `/admin/recruitments/[id]`)
5. Recruitment Studio (`/admin/studio/*`)
6. JSON Import Manager (`/admin/studio/import`)
7. Monitoring & Notifications (`/admin/monitoring`)
8. Users (`/admin/users`)
9. Analytics (`/admin/analytics`)
10. System Settings (`/admin/settings`)
11. Audit Logs (`/admin/audit`)

## Reusable vs. Restructuring Assessment
- **Reusable:** `AdminShell`, `StudioShell`, 11-section centralized editor (`/admin/recruitments/[id]`), Context-Aware JSON Import Manager (`/admin/studio/import`), Template Library, 5-level Validator, Year Manager, Bulk ZIP Import, and Monitoring Control Center.
- **Secondary Cross-Cycle Pages Preserved:** `/admin/vacancies`, `/admin/cutoffs`, `/admin/eligibility`, `/admin/sources`, `/admin/changes`, `/admin/imports` remain accessible as cross-cycle tools.
- **Remaining Gap:** Admin edits persist to `localStorage` (`STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES`) instead of PostgreSQL transactions, and `Demo Admin Mode` is a client-side toggle rather than server-enforced RBAC.
