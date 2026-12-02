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

- **Persistence:** User profile, applications, bookmarks, document metadata, and admin edits persist in browser `localStorage` rather than a live PostgreSQL database.
- **Authentication:** `/admin/*` uses a toggleable Demo Admin Mode instead of production authentication/RBAC (e.g., Auth.js / JWT).
- **Document Storage:** Actual file binaries are not persisted in `localStorage` for privacy; production requires encrypted object storage (S3/R2) with signed URLs.
- **Data Ingestion:** Production requires scheduled scrapers/editorial verification workflows for official government portals.
