# ExamProfile — Frontend Audit

## Classification Matrix

| Area | Route / Component | Classification | Verified Evidence |
|---|---|---|---|
| Landing Page | `src/app/page.tsx` | `FULLY_IMPLEMENTED` | Hero with `/hero-chibi.gif`, interactive preview tabs, categories, footer |
| Dashboard | `src/app/dashboard/page.tsx` | `PARTIALLY_IMPLEMENTED` | Deterministic recommendations, eligibility stats, pending confirmations; backed by `localStorage` |
| Job Discovery | `src/app/jobs/page.tsx` | `FULLY_IMPLEMENTED` | Multi-filter, search, sort, mobile drawer, chips, pagination, 3 user actions |
| Recruitment Profile | `src/components/jobs/RecruitmentDetailClient.tsx` | `FULLY_IMPLEMENTED` | 8 tabs, Recharts vacancy chart, Salary Calculator, Exam Pattern, Post Eligibility Explorer |
| Post Profile | `src/app/jobs/[slug]/posts/[postSlug]/page.tsx` | `FULLY_IMPLEMENTED` | Independent post profile with salary, vacancies, eligibility, cutoffs |
| Eligibility Calculator | `src/app/eligibility/page.tsx` | `FULLY_IMPLEMENTED` | Multi-level AST evaluation + inline contextual inputs (`heightCm`, `experienceYears`) |
| My Jobs & Preferences | `src/app/my-jobs/*` | `PARTIALLY_IMPLEMENTED` | Applied vs Interested separation, timeline, drag-drop preferences; `localStorage` persistence |
| Calendar & Clash Detector | `src/app/calendar/page.tsx` | `PARTIALLY_IMPLEMENTED` | Month/week views, filters, exact-date clash detector; lacks background cron push |
| Syllabus & PYQs | `src/app/syllabus/page.tsx` | `PARTIALLY_IMPLEMENTED` | Hierarchical progress tracking + PYQ filtering; seeded demo data only |
| Personal Workspace | `src/app/workspace/page.tsx` | `PARTIALLY_IMPLEMENTED` | Fee ledger, Exam Centre Manager, JSON export; `localStorage` only |
| Auth Screens (`/login`, `/register`) | — | `NOT_IMPLEMENTED` | No dedicated login/signup UI routes yet |
