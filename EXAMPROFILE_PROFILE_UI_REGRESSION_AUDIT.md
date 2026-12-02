# EXAMPROFILE — CRITICAL UI REGRESSION AUDIT & FEATURE RESTORATION

- **Branch:** `fix/ui-regression-profile-salary-restoration` (branched from `9815ba3`)
- **Priority:** P0 — Critical Product Functionality Regression
- **Status:** Restored & Verified

---

## 1. Executive Summary & Root Cause

During P0–P4 development, public recruitment profile tabs and the interactive **Deterministic Salary Calculator** disappeared from `/jobs/[slug]` across all 23 recruitment cycles.

### Exact Root Causes Identified from Git History
1. **Exclusive DRPE Branching (`51c049c`) + Full-Catalog DRPE Publishing (P2/P3)**:
   - In commit `51c049c` (`feat: implement dynamic recruitment profile engine and JSON CMS`), `src/components/jobs/RecruitmentDetailClient.tsx` introduced an exclusive `if/else` branch:
     ```tsx
     {publishedDrpe ? (
       <DynamicProfileRenderer document={publishedDrpe} />
     ) : (
       <> ... 8 standard tabs + SalaryCalculatorWidget + PostComparisonAndList + PostEligibilityExplorer + BarChart + Cutoffs + Dates + Documents ... </>
     )}
     ```
   - Subsequently, all 23 recruitment cycles in PostgreSQL received `PUBLISHED` DRPE `publishedConfig` documents, most containing only 3–4 DRPE tabs (`Overview`, `Exam Pattern` or `Important Dates`, `Documents & Links`) and none containing `SalaryCalculatorWidget`, `PostComparisonAndList`, `PostEligibilityExplorer`, `Vacancies` Recharts `BarChart`, `Cutoffs`, or `Syllabus`.
   - Because `publishedDrpe` was truthy for all 23 recruitments, `RecruitmentDetailClient` bypassed the entire standard relational tab experience and Salary Calculator.
2. **Removed Exam Pattern Explorer (`5166778`)**:
   - In commit `5166778` (`fix(p0-p1)`), static `EXAM_PATTERNS` imports were removed from `RecruitmentDetailClient.tsx` without migrating `Syllabus` or structured exam pattern fallback into the recruitment detail page.
3. **Cycle-Only Salary Calculator (`7e2f803`)**:
   - `SalaryCalculatorWidget` (`src/components/jobs/SalaryCalculatorWidget.tsx`) originally accepted only cycle-level `basicPay` and `payLevel`, without a post selector for post-specific pay levels (`RecruitmentPost.salary`).

---

## 2. Restorations Implemented

1. **Unified DRPE + Relational Tab Engine (`src/components/jobs/RecruitmentDetailClient.tsx`, `src/features/recruitment-profile/components/DynamicProfileRenderer.tsx`)**:
   - Exported `DrpeSectionTree` from `DynamicProfileRenderer.tsx` while keeping `<DynamicProfileRenderer>` unchanged for admin preview and `drpeRenderer.test.tsx`.
   - Replaced the exclusive `publishedDrpe ? ... : ...` branch in `RecruitmentDetailClient.tsx` with a unified tab merger (`unifiedTabs`):
     - Preserves all visible/enabled DRPE tabs in their exact `publishedDrpe.layout.tabs` order (including custom tabs such as `Typing & CPT`, `Physical (PET/PST)`, `Selection & Medical`, `Cadres & Pay`, `Written & SSB`, `3-Phase Selection`, `Eligibility & GATE`, `Exam & LPT`).
     - Merges matching relational capabilities (`Posts & Salary` with `PostComparisonAndList` + `SalaryCalculatorWidget`, `Vacancies` with Recharts `BarChart` + category table, `Eligibility` with personal evaluation + `PostEligibilityExplorer`, `Selection Process` with PostgreSQL `stages`, `Important Dates`, `Documents` with `OfficialSource` links) into those tabs.
     - Automatically appends any missing standard tabs (`Salary Calculator`, `Cutoffs`, `Syllabus`, etc.) with honest pending-data states when cycle cutoffs or syllabi are not yet published.
   - Connected `/api/v1/syllabi?recruitmentId=...&examinationId=...` directly to the restored `Syllabus` tab.
2. **Post-Specific Deterministic Salary Calculator (`src/components/jobs/SalaryCalculatorWidget.tsx`)**:
   - Added a `posts?: RecruitmentPost[]` prop and post-selection dropdown (`Select post for salary calculation`) so users can switch between notified posts (e.g., SSC CGL Level 8 AAO `₹47,600` vs Level 5 Auditor `₹29,200`) and see exact post-specific pay levels, sources, and `VerificationBadge`.
   - Preserved all original deterministic formulas in `src/lib/salaryCalculator.ts` (`DA`, `HRA` for City Class X/Y/Z, `TA`, `NPS`, `CGHS`, `Estimated Gross`, `Estimated In-Hand`).
   - Added explicit distinction between **Official Basic Pay / Source**, **User-Selected Assumptions** (City Class & Rate Schedule), and **Calculated Estimates**, plus an explicit limitation notice if `basicPay <= 0`.

---

## 3. Verification Summary

| Check | Scope | Result |
| :--- | :--- | :--- |
| TypeScript (`npx tsc --noEmit`) | Entire repository | Passed (0 errors) |
| ESLint (`npm run lint`) | Entire repository | Passed (0 errors, 6 pre-existing warnings) |
| Vitest (`npx vitest run --fileParallelism=false`) | 22 test files, 71 tests | Passed (71/71 passed, including `uiRegressionRestoration.test.tsx` & `profileRegression23.test.ts`) |
| Production Build (`npm run build`) | Next.js 16.4.6 (Turbopack) | Passed (88/88 static/partial-prerender pages) |
| Live Browser Verification | `/jobs/ssc-cgl-2026` (1280×800) & `/jobs/ssc-gd-constable-2026` (390×844) | Passed (11 tabs rendered, post & city class recalculation verified, custom DRPE tabs verified, 0 console/page errors) |
