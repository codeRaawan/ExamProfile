# ExamProfile — Indian Government Recruitment Intelligence Platform

**One profile. Every opportunity. Complete recruitment intelligence.**

ExamProfile is an interactive full-stack prototype built with Next.js (App Router), TypeScript, Tailwind CSS, Recharts, and Zod, styled with an iPhone-inspired Claymorphism design system.

> **DEMO DATA — NOT OFFICIAL:** All recruitment notifications, vacancy breakdowns, cutoffs, dates, and eligibility rules in this prototype are illustrative demonstration datasets. Always verify with official government notifications before applying.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment (optional for prototype)**
   ```bash
   cp .env.example .env.local
   ```
3. **Run development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
4. **Run tests, typecheck, lint, and production build**
   ```bash
   npm test
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

## Application Routes

- `/` — Product landing page with live interactive preview
- `/dashboard` — Personalized command center (profile completion, eligibility summary, deadlines, notifications, exam schedule)
- `/jobs` — Multi-filter job discovery engine (22 demo cycles across SSC, UPSC, BPSC, Railway, Banking, Bihar Govt, State PSC, Defence, Teaching, PSU)
- `/jobs/[slug]` — 8-tab recruitment profile (Overview, Vacancies, Eligibility, Selection Process, Salary, Cutoffs, Important Dates, Documents)
- `/eligibility` — Deterministic, rule-versioned eligibility calculator
- `/applications` — Interactive application tracker (card/table views, status updates, document links, notes)
- `/calendar` — Month & week recruitment calendar with event filters
- `/intelligence` — Recharts cutoff & vacancy analytics + side-by-side recruitment comparison
- `/documents` — Document vault metadata prototype (with localStorage security notice)
- `/profile` — Aspirant profile editor feeding dashboard & eligibility engine
- `/settings` — Prototype preferences, demo admin toggle, and reset control
- `/admin` + `/admin/{organizations,exams,recruitments,vacancies,eligibility,cutoffs,sources}` — Demo Admin Control Center

## Architecture & Future PostgreSQL Migration

- Static demonstration catalog (`src/data/`) is cleanly separated from user-specific state (`src/lib/storage.ts`, `src/context/ExamProfileContext.tsx`).
- Full relational PostgreSQL schema is defined in `prisma/schema.prisma` covering `Organization`, `Examination`, `Recruitment`, `RecruitmentVacancy`, `EligibilityRule`, `RecruitmentStage`, `RecruitmentDate`, `RecruitmentCutoff`, `OfficialSource`, `UserProfile`, `UserApplication`, `UserDocumentMetadata`, `UserNotification`, and `Bookmark`.

## Known Limitations & Production-Readiness Gaps

- **Distributed Rate Limiting (Requires Infrastructure):** Rate limiting uses a provider-neutral interface (`src/lib/rateLimit.ts`) backed by an in-memory single-instance store by default; horizontal multi-replica deployments require configuring a distributed adapter (e.g., Redis).
- **Scheduled Monitoring Trigger (Awaiting External Scheduler):** `POST /api/monitoring/cron` implements an authenticated, concurrency-locked background monitoring runner (`MONITORING_CRON_SECRET`), and requires an external scheduler/cron service in production.
- **Document Storage:** Actual uploaded file binaries are not persisted in PostgreSQL; production requires encrypted object storage (S3/R2) with signed URLs.
- **Pending Manual Research:** `44` PDF-bound manual verification queue items and `24` `HISTORICAL_ONLY_UNVERIFIED` historical cutoffs still require human inspection of official government PDFs.


## Batch 11 Verification Summary
- **Integration & Infrastructure Audit:** 51 API route files inventoried; PostgreSQL atomic row lock + 5-min stale-lock recovery verified for `POST /api/monitoring/cron`; isolated `pg_dump`/`psql` restoration verified (`examprofile_restore_test`); `31/31` Vitest (`94/94` tests) and `10/10` Playwright E2E passing.

## Batch 11.5 — Public Landing Page, Auth Routing & Candidate Master Profile
- Added public landing page at `/` for unauthenticated visitors and removed demo login / Demo Admin Mode UI.
- Enforced auth-aware routing (`/` -> `/dashboard` or `/admin` when authenticated; protected candidate routes -> `/login?next=<safePath>`).
- Extended PostgreSQL schema with normalized Candidate Master Profile tables (`UserQualification`, `UserWorkExperience`, `UserPhysicalProfile`, `UserDefenceProfile`, `UserLanguageSkill`), completeness engine (`src/lib/profileCompleteness.ts`), 9-step `/profile` editor, and deterministic eligibility integration (`src/lib/eligibilityEngine.ts`).

## Batch 11.6 — Mobile-First Responsive UI & Official Branding
- Added normalized `BrandingAsset` registry (`prisma/migrations/20261203155100_batch11_6_branding_registry`), local verified official logos in `public/branding/orgs/`, `<BrandLogo />` resolution (`Exam > Org > Placeholder`), and `/admin/branding` management UI.
- Verified zero horizontal overflow and responsive navigation across `320x720`, `360x800`, `390x844`, `430x932`, `768x1024`, `1280x800`, and `1440x900`.

## Batch 12 — Final Product Audit & Deployment Readiness
- Completed full end-to-end verification across public journeys, candidate master profile, deterministic eligibility, admin/DRPE studio, branding, SEO, and isolated PostgreSQL backup/restore (`33/33` Vitest files, `24/24` Playwright E2E tests).
- Verdict: `RELEASE CANDIDATE — APPLICATION VERIFIED, INFRASTRUCTURE BLOCKED` (pending Redis, external cron, and production secrets).

## Batch 12.1 — Account Access & Personalized Notifications
- Added `npm run db:provision-dev` (`scripts/provision-dev-accounts.ts`) for development-only Admin (`admin.dev@examprofile.in`) and Demo Candidate (`demo.candidate@examprofile.in`) provisioning stored in `.env.local`.
- Implemented personalized recruitment notifications (`RecruitmentNotificationEvent`, `CandidateNotification`, `/notifications`, `/api/v1/me/notifications`) triggered strictly by explicit `Interested` or `Watchlist` subscriptions.
