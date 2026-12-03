# ExamProfile — Batch 12 Recruitment Profile & Salary Calculator Audit

## 1. Profile Completeness & Tab Inventory (Verified Facts)
- **Component:** `src/components/jobs/RecruitmentDetailClient.tsx`
- **Unified Tabs (11+):** `Overview`, `Posts & Salary`, `Salary Calculator`, `Vacancies`, `Eligibility`, `Selection Process`, `Cutoffs`, `Syllabus`, `Important Dates`, `Documents`, plus any published Custom DRPE tabs.
- **Mobile Navigation:** `<select id="mobile-tab-selector">` (`<640px`) + horizontally scrollable `tablist` keep all tabs accessible without clipping.
- **Relational Isolation:** Data is scoped by `recruitment.id` / `recruitment.slug` (`api/drpe/profiles/[slug]`, `api/v1/posts/[id]/salary`, `api/v1/posts/[id]/cutoffs`, `api/v1/posts/[id]/eligibility`), preventing cross-examination data leakage.

## 2. Salary Calculator Audit (Verified Facts & Automated Tests)
- **Implementation:** `src/lib/postIntelligence.ts` & `src/components/jobs/RecruitmentDetailClient.tsx`.
- **Calculations Verified:** Pay Level / Basic Pay selection, DA/HRA/TA city-tier calculations, NPS/CGHS deductions, gross and estimated in-hand salary, clearly distinguishing official Pay Matrix figures from estimated allowance/in-hand calculations.
- **Automated Tests:** `src/test/postIntelligence.test.ts` (2/2), `src/test/profileRegression23.test.ts` (23/23 PostgreSQL recruitments verified), `e2e/public-profiles.spec.ts` (SSC CGL 11 tabs & Salary Calculator).
