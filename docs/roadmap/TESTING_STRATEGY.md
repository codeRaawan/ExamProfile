# ExamProfile — Testing Strategy

## Current Automated Coverage (38 Passing Tests across 9 Files)
- `src/test/eligibilityEngine.test.ts` (6 tests) — Age boundaries, relaxations, qualification, physical standards.
- `src/test/multiLevelEligibility.test.ts` (5 tests) — Exam/Cycle/Post independence, AND/OR AST, gender overrides, corrigendum re-evaluation.
- `src/test/monitoringEngine.test.ts` (5 tests) — Official domain validation, fingerprinting, tracking-only notifications, confirmation audit.
- `src/test/postIntelligence.test.ts` (2 tests) — Multi-post profiles, exam-level vs post-allocation cutoffs, `null` preservation.
- `src/test/completeProductEngines.test.ts` (5 tests) — Salary City X/Y/Z, clash detector, notification diffing, recommendations, security primitives.
- `src/test/cmsStudio.test.ts` (7 tests) — All 10 templates, strict schema errors, `null` handling, `CREATE`/`PARTIAL_UPDATE`/`CLONE`, migrations.
- `src/test/adminRestructuring.test.ts` (2 tests) — Target context mismatch validation, `REPLACE_SELECTED_SECTION`.
- `src/test/filtersAndValidation.test.ts` (5 tests) — Search, filtering, sorting, Zod, `localStorage`.
- `src/test/recruitmentDetail.test.tsx` (1 test) — React component tab rendering.

## Target Additions for Stages 2–12
1. **Prisma Integration Tests:** Run against ephemeral PostgreSQL test DB verifying foreign keys, `@@unique` constraints, and `$transaction` rollbacks.
2. **API Route Tests:** Test `/api/v1/*` auth (`401`/`403`), rate limiting (`429`), and Zod validation (`400`).
3. **E2E Browser Tests (Playwright):** Verify end-to-end flows on `/jobs`, `/admin/recruitments/[id]`, `/admin/studio/import`, and `/my-jobs`.
