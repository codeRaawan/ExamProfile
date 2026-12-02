# ExamProfile — Admin Panel Audit & Redesign Plan

**Date:** 2026-12-02 23:09 IST  
**Branch:** `feature/dynamic-recruitment-profile-engine`  

---

## Route-by-Route Audit & Classification

| # | Route | Current State | Classification | Planned Action |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `/admin` (Dashboard) | Has `DrpeOverviewWidget` + localStorage counts + 8 nav cards | **MODIFY** | Wire all counts (Organisations, Examinations, Profiles, Published, Drafts, Pending Verification, Recent Activity) to PostgreSQL `/api/admin/drpe/overview`; simplify quick actions to 4 core actions. |
| 2 | `/admin/organizations` | PostgreSQL + RBAC CRUD, search, filter, pagination, archive | **KEEP** | Already functional & simple; preserve cleanly. |
| 3 | `/admin/exams` | PostgreSQL + RBAC CRUD, mandatory org, archive | **KEEP** | Already functional & simple; preserve cleanly. |
| 4 | `/admin/recruitments` | Reads/writes `useExamProfile()` localStorage only | **FIX / MODIFY** | Connect to PostgreSQL `/api/admin/recruitments` (create, list, search, filter by org/exam/year/status, open in Studio `/admin/studio?cycle=ID`, View Public Profile `/jobs/[slug]`). |
| 5 | `/admin/studio` | Overview cards linking to 9 sub-pages | **MODIFY** | Streamline Studio around 4 clear working areas: **Profile Content**, **Custom Sections**, **JSON**, and **Preview & Publish** (embedded directly on `/admin/studio` with `/admin/studio/editor` preserved). |
| 6 | `/admin/studio/import` | Uses client `localStorage` CMS + 4 legacy modes | **MODIFY** | Simplify to **3 clear PostgreSQL modes**: (1) Complete Profile, (2) Update Existing Tab, (3) Add New Tab, with dry-run diff summary, validation, and rollback. |
| 7 | `/admin/monitoring` | Reads/writes `useExamProfile()` localStorage | **FIX / MODIFY** | Connect to PostgreSQL `/api/admin/monitoring` (`MonitoredOfficialSource`, `OfficialRecruitmentEvent`, `SourceCheckLog`) with "Open in Studio" link for review & update; keep Method A public-source-only rules. |
| 8 | `/admin/users` | Reads/writes `useExamProfile()` localStorage despite `/api/admin/users` existing | **FIX** | Connect directly to `/api/admin/users` (list, search, role assignment, org-scoped permissions, activate/deactivate). |
| 9 | `/admin/analytics` | Reads `useExamProfile()` + `DrpeOverviewWidget` | **MODIFY** | Replace mock counts with real PostgreSQL DRPE analytics (profiles, imports, recently updated profiles). |
| 10 | `/admin/settings` | Writes `useExamProfile()` localStorage only | **FIX** | Connect directly to PostgreSQL `/api/admin/drpe/settings` (`SUPER_ADMIN`-gated minimal Profile, Import, and Publishing settings). |
| 11 | `/admin/audit` | Combines DB `AuditLog` + localStorage logs | **MODIFY** | Make purely PostgreSQL-backed & read-only via `/api/admin/drpe/overview` with search & action filter. |

## Redundant / Overcomplicated Elements Removed or Consolidated
- Replaced multi-modal legacy Studio JSON mode clutter on `/admin/studio/import` with the 3 canonical DRPE modes.
- Removed fake `localStorage`-only settings persistence on `/admin/settings` and fake user table on `/admin/users` in favor of real PostgreSQL APIs.
