# EXAMPROFILE — BATCH 4 REMEDIATION & MANUAL VERIFICATION WORKFLOW REPORT

**Final Status:** `PARTIALLY COMPLETE — OFFICIAL OR MANUAL RESEARCH GAPS REMAIN`
*(All 54 historical cutoffs were validated, all 62 open backlog items received explicit dispositions, all 35 stale provenance entries were re-verified, all 24 official sources were checked, and the Admin Manual Verification Queue workflow was built and verified. 44 PDF-bound items remain queued for manual document review and 18 items remain `NOT_PUBLISHED` awaiting 2026/2027 official releases.)*

- **Branch:** `remediation/batch-4-cutoff-validation-backlog` (branched from `8a4a75b`)
- **Stable Integration Preserved:** `integration/examprofile-p0-p4-stable` (`f4110ab`)
- **Pre-Batch-4 Backup:** `examprofile_pre_batch4.sql` (`1,366,813` bytes via `pg_dump`)
- **Schema Migrations:** `0` new migrations needed (existing `ProvenanceVerificationStatus` and `AdminPermission` enums support the complete manual verification workflow)

---

## 1. Phase-by-Phase Execution Summary

1. **Phase 1 — 54 Historical Cutoff Records (`batch4_historical_cutoff_validation.csv`):**
   - Validated all **54** `RecruitmentCutoff` records across `upsc-cse-2026` (30), `ssc-chsl-2026` (10), `ssc-cgl-2026` (10), and `upsc-cds-i-2027` (4).
   - **100%** verified as `isDemoData = false`, strictly belonging to prior years (`2024` and `2025`, `< recruitment.year`), classified `HISTORICAL_ONLY` so they never contaminate 2026/2027 current-cycle cutoffs.
2. **Phase 2 — 62 Open Backlog Items (`batch4_backlog_disposition.csv`):**
   - **44** PDF-bound items classified `PENDING_MANUAL_RESEARCH` and routed to the Admin Manual Verification Queue (`batch4_manual_verification_queue.csv`).
   - **18** items classified `NOT_PUBLISHED` (awaited 2026/2027 notifications & unreleased cycle cutoffs).
3. **Phase 3 — 35 Stale Provenance Records (`batch4_provenance_reverification.csv`):**
   - Re-verified all 35 entries without inflating freshness/verification status: PDF-bound breakups classified `PENDING_MANUAL_RESEARCH`; awaited 2026/2027 cycles classified `PENDING_RESEARCH`.
4. **Phase 4 — Admin Manual Verification Queue:**
   - **Repository:** `src/lib/db/repositories/manualVerificationQueue.ts` (`listManualVerificationQueue`, `submitManualVerification`, `reviewManualVerification`, `getBacklogScope`), exported in `src/lib/db/repositories/index.ts`.
   - **API:** `src/app/api/admin/manual-queue/route.ts` (`GET`, `POST`) enforcing `requireAdmin()`, organisation/examination-scoped `hasPermission()`, and Zod validation.
   - **Admin UI:** `src/app/admin/verification-queue/page.tsx` + navigation tab in `src/components/layout/AdminShell.tsx`.
   - **Workflow:** `PENDING_MANUAL_RESEARCH` (`PENDING_RESEARCH`) → `SUBMITTED_FOR_REVIEW` (`PENDING_VERIFICATION`) → `APPROVED` (`VERIFIED` + `OfficialSource` + `FieldProvenance` + `FieldProvenanceHistory` + `AuditLog`), with `REJECTED` (`CORRECTION_REQUIRED`) returning items to the queue.
5. **Phase 5 — 24 Official Source Records (`batch4_official_source_validation.csv`):**
   - **13 / 24** reachable (`HTTP 200`); **11 / 24** WAF/timeout/404 preserved without unofficial replacements.

---

## 2. Verification & Browser Regression Results

- `npx prisma validate`: passed
- `npx tsc --noEmit`: passed (`0` errors)
- `npm run lint`: passed (`0` errors; `6` pre-existing warnings)
- `npx vitest run --fileParallelism=false`: passed — **23 test files, 74 tests passed** in `58.25s` (including `src/test/batch4ManualQueueAndCutoffs.test.ts` 3/3)
- `npm run build`: passed — Next.js 16.4.6 (Turbopack), **90/90** pages generated
- **Live Browser (`http://localhost:3000`):**
  - `/admin/verification-queue` (`1280×800`): HTTP `200`, filters & unauthenticated `401` handled cleanly, `0` HTTP `>=500`.
  - `/jobs/ssc-cgl-2026` (`1280×800`): Historical Cutoff Trends (`2025` & `2024`) + Post-Allocation Cutoffs + Salary Calculator post & city-class recalculation verified.
  - `/jobs/ssc-gd-constable-2026` (`390×844` mobile): Newly enriched CBE Syllabus (Parts A–D) rendered with `0` horizontal overflow and `0` console/page errors.
