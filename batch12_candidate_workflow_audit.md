# ExamProfile — Batch 12 Candidate Workflow Audit

## 1. Authentication & Session Security (Verified Facts)
- **Registration & Login:** `src/app/api/auth/register/route.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`.
- **Session Storage:** Hashed opaque session tokens stored in PostgreSQL `Session` table (`httpOnly`, `SameSite=Lax`, `Secure` in production); zero tokens or passwords in `localStorage`/`sessionStorage`.
- **Route Protection:** `src/middleware.ts` + `CandidateAuthGate` protect `/dashboard`, `/profile`, `/applications`, `/documents`, `/my-jobs`, `/workspace`, and `/settings` with `/login?next=<safePath>` validated by `isSafeRedirectPath()`.
- **Ownership Isolation:** `/api/profile` (`GET`/`PATCH`/`PUT`) derives `userId` strictly from `requireCandidate()`, ignoring any client-supplied `userId`.

## 2. Candidate Master Profile & Dashboard (Verified Facts)
- **9-Step Progressive Profile (`src/app/profile/page.tsx`):** Covers Identity & Contact, Reservation & Quotas, Education History (`UserEducation`), Skills & Certifications (`UserQualification`), Work Experience (`UserWorkExperience`), Physical Standards (`UserPhysicalProfile`), Defence & NCC (`UserDefenceProfile`), Languages & Goals (`UserLanguageSkill`), and Document Readiness.
- **Completeness Engine (`src/lib/profileCompleteness.ts`):** Excludes non-applicable conditional sections (`defence`, `physical`, `experience`) from penalizing overall completeness.
- **Dashboard & Tracker (`src/app/dashboard/page.tsx`, `src/app/applications/page.tsx`):** Hydrates from PostgreSQL, renders branding logos, watchlist, and application tracker scoped to the authenticated user.
- **Automated Tests:** `src/test/authRbacStage3.test.ts` (3/3), `src/test/phase2PostgresUserApi.test.ts` (1/1), `e2e/batch11-auth-and-rbac-e2e.spec.ts`, `e2e/batch12-end-to-end-journeys.spec.ts`.
