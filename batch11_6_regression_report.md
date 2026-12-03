# ExamProfile — Batch 11.6 Regression Report

## Verified Non-Regression Areas
- **Authentication & RBAC:** `/api/admin/branding` & `/api/admin/branding/upload` enforce `requireAdmin()` (`401` when unauthenticated). Ordinary candidates do not see the `/admin` link in `AppShell` sidebar or mobile drawer.
- **Candidate Profile & Eligibility Engine:** All Batch 11.5 and prior unit/integration tests pass (`33/33` Vitest files, `104/104` tests).
- **Public Recruitment Profiles & DRPE Studio:** All 22 Playwright E2E tests pass across 7 viewports (`320x720` through `1440x900`), including SSC CGL 11-tab rendering, Salary Calculator, Visual Custom Tab Editor, and Admin Manual Queue.
