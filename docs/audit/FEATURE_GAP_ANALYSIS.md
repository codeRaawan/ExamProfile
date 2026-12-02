# ExamProfile — 36-Module Feature Inventory & Gap Analysis

| # | Feature | Status | Route / Component | API | DB Support | Missing Functionality | Complexity | Stage |
|---|---|---|---|---|---|---|---|---|
| 1 | Organisation management | `PARTIALLY_IMPLEMENTED` | `/admin/organizations` | `GET /api/v1/organizations` | `Organization` | Server CRUD API & Prisma columns | LOW | Stage 4 |
| 2 | Examination management | `PARTIALLY_IMPLEMENTED` | `/admin/exams` | `GET /api/v1/examinations` | `Examination` | Server CRUD API & default templates | LOW | Stage 4 |
| 3 | Recruitment-cycle management | `PARTIALLY_IMPLEMENTED` | `/admin/recruitments` | `GET /api/v1/recruitments` | `Recruitment` | Server-side cycle persistence | MEDIUM | Stage 5 |
| 4 | Centralized Recruitment Editor | `PARTIALLY_IMPLEMENTED` | `/admin/recruitments/[id]` | None (client state) | Partial | Server autosave & version history | HIGH | Stage 5 |
| 5 | JSON CMS | `PARTIALLY_IMPLEMENTED` | `/admin/studio/*`, `src/lib/cms/*` | None | `NotificationVersion` | Prisma `$transaction` persistence | HIGH | Stage 6 |
| 6 | Bulk import (JSON/ZIP) | `PARTIALLY_IMPLEMENTED` | `/admin/studio/bulk` | None | None (`ImportJob` needed) | Server batch job & DB persistence | MEDIUM | Stage 6 |
| 7 | Version history & rollback | `PARTIALLY_IMPLEMENTED` | `/admin/studio/history` | None | None (`ImportHistory` needed) | DB snapshot rollback | MEDIUM | Stage 6 |
| 8 | Validation & publishing | `PARTIALLY_IMPLEMENTED` | `validator.ts`, `/admin/studio/validation` | None | `VerificationStatus` | Server RBAC approval gate | MEDIUM | Stage 7 |
| 9 | Public recruitment discovery | `PARTIALLY_IMPLEMENTED` | `/jobs`, `jobFilters.ts` | `GET /api/v1/recruitments` | `Recruitment` | DB-backed search & saved searches | MEDIUM | Stage 8 |
| 10 | Examination profiles | `FULLY_IMPLEMENTED` | `/jobs/[slug]` | `GET /api/v1/recruitments/[id]` | `Recruitment` | DB hydration | LOW | Stage 9 |
| 11 | Post profiles | `FULLY_IMPLEMENTED` | `/jobs/[slug]/posts/[postSlug]` | `GET /api/v1/recruitments/[id]/posts` | `RecruitmentPost` | FK relation in Prisma | MEDIUM | Stage 9 |
| 12 | Salary calculations | `FULLY_IMPLEMENTED` | `salaryCalculator.ts`, `SalaryCalculatorWidget` | `GET /api/v1/posts/[id]/salary` | `PostSalary` | DB-backed rate schedules | LOW | Stage 9 |
| 13 | Vacancy analytics | `FULLY_IMPLEMENTED` | `/intelligence`, `/jobs/[slug]` | `GET /api/v1/recruitments/[id]/vacancies` | `PostVacancy` | Historical DB aggregation | LOW | Stage 9 |
| 14 | Cutoff analytics | `FULLY_IMPLEMENTED` | `/intelligence`, `POST_CUTOFFS` | `GET /api/v1/posts/[id]/cutoffs` | `PostCutoff` | DB-backed multi-year queries | LOW | Stage 9 |
| 15 | Eligibility engine | `FULLY_IMPLEMENTED` | `multiLevelEligibility.ts`, `/eligibility` | `GET /api/v1/me/eligibility` | `EligibilityRuleGroup` | Server rule persistence | MEDIUM | Stage 10 |
| 16 | Candidate Eligibility Passport | `PARTIALLY_IMPLEMENTED` | `/profile`, `/eligibility` | None | `UserProfile` | Server profile API | LOW | Stage 10 |
| 17 | Applied Jobs | `PARTIALLY_IMPLEMENTED` | `/my-jobs`, `/my-jobs/[id]` | `GET/POST /api/v1/me/applications` | `UserApplication` | DB persistence & `@@unique` | MEDIUM | Stage 11 |
| 18 | Interested Watchlist | `PARTIALLY_IMPLEMENTED` | `/my-jobs` | `GET/POST /api/v1/me/watchlist` | `UserWatchlist` | DB persistence | LOW | Stage 11 |
| 19 | Post Preference Manager | `PARTIALLY_IMPLEMENTED` | `/my-jobs/preferences` | None | `UserPostPreference` | Server API persistence | LOW | Stage 11 |
| 20 | Calendar | `FULLY_IMPLEMENTED` | `/calendar` | None | `RecruitmentDate` | iCal export / push reminders | LOW | Stage 11 |
| 21 | Exam Clash Detector | `FULLY_IMPLEMENTED` | `clashDetector.ts`, `/calendar` | None | `RecruitmentDate` | Persist clash alerts | LOW | Stage 11 |
| 22 | Official monitoring | `PARTIALLY_IMPLEMENTED` | `monitoringEngine.ts`, `/admin/monitoring` | `POST /api/monitoring/check` | `MonitoredOfficialSource` | Scheduled background cron | HIGH | Stage 12 |
| 23 | Notification Change Detector | `PARTIALLY_IMPLEMENTED` | `changeDetector.ts`, `/admin/changes` | None | `NotificationVersion` | Automated diff persistence | MEDIUM | Stage 12 |
| 24 | Student confirmation workflow | `PARTIALLY_IMPLEMENTED` | `PendingConfirmationsCard` | `POST /api/v1/me/confirmations` | `StudentConfirmationResponse` | DB persistence | MEDIUM | Stage 12 |
| 25 | Notification Centre | `PARTIALLY_IMPLEMENTED` | `AppShell.tsx` | `GET /api/v1/me/notifications` | `UserNotification` | DB persistence & push | LOW | Stage 12 |
| 26 | Syllabus Explorer | `PARTIALLY_IMPLEMENTED` | `/syllabus` | None | `Syllabus` | DB-backed progress sync | LOW | Stage 9 |
| 27 | PYQ archive | `PARTIALLY_IMPLEMENTED` | `/syllabus` | None | `PreviousYearPaper` | Admin PYQ upload/import UI | LOW | Stage 9 |
| 28 | Document checklist | `PARTIALLY_IMPLEMENTED` | `/documents` | None | `UserDocumentMetadata` | Server metadata API | LOW | Stage 11 |
| 29 | Exam Centre Manager | `PARTIALLY_IMPLEMENTED` | `/workspace` | None | `ExamCentre` | Server API persistence | LOW | Stage 11 |
| 30 | Personal notes | `PARTIALLY_IMPLEMENTED` | `/applications`, `/my-jobs` | None | `UserApplication.notes` | Server API persistence | LOW | Stage 11 |
| 31 | Saved searches | `NOT_IMPLEMENTED` | — | None | None | Saved filter presets model & UI | LOW | Stage 8 |
| 32 | User analytics | `PARTIALLY_IMPLEMENTED` | `/dashboard`, `/workspace` | None | Derived | Server aggregation | LOW | Stage 12 |
| 33 | Admin analytics | `PARTIALLY_IMPLEMENTED` | `/admin/analytics` | None | Derived | Server metrics & view counts | MEDIUM | Stage 12 |
| 34 | REST API | `PARTIALLY_IMPLEMENTED` | `/api/v1/*` | 15 routes | Schema only | Wire Prisma + Admin APIs | MEDIUM | Stage 2–7 |
| 35 | Security and audit logs | `PARTIALLY_IMPLEMENTED` | `security.ts`, `/admin/audit` | None | `AuditLog` | Server auth & DB audit writes | HIGH | Stage 3 |
| 36 | Backup and recovery | `NOT_IMPLEMENTED` | — | None | None | Automated pg_dump & restore runbook | MEDIUM | Stage 12 |
