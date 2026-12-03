# EXAMPROFILE — BATCH 3: POST-WISE VACANCY, HISTORICAL CUTOFF & PROVENANCE REMEDIATION REPORT

**Final Status:** `PARTIALLY COMPLETE — OFFICIAL OR MANUAL RESEARCH GAPS REMAIN`
*(All 31 `C_PostVacancy` items, 22 `I_Cutoffs` items, 35 stale provenance records, and 5 remaining syllabus gaps were assessed. 54 verified 2024 & 2025 official historical cutoff records were added cleanly without copying prior years into 2026/2027 current cycles, lifting Average Data Completeness to `88` [Good]. PDF-bound category breakups and unreleased 2026/2027 notices remain explicitly pending without PDF extraction, OCR, or guessing.)*

- **Branch:** `remediation/batch-3-vacancy-cutoff-provenance` (branched from `08b4453`)
- **Pre-Batch-3 Backup:** `examprofile_pre_batch3.sql` (`1,353,338` bytes)

## 1. Initial vs. Final Database State

| Metric | Pre-Batch 3 (`08b4453`) | Post-Batch 3 | Change |
| :--- | :---: | :---: | :--- |
| Organisations / Exams / Cycles / Posts | 11 / 22 / 23 / 45 | 11 / 22 / 23 / 45 | Preserved |
| Historical `RecruitmentCutoff` Rows | 0 | **54** | **+54** (2024 & 2025 official cutoffs) |
| Structured Syllabi | 18 | 18 | Preserved (5 pending/awaited) |
| Open Research Backlog Items | 62 | 62 | All 62 reviewed & timestamped (`2026-12-03`) |
| Stale Provenance Records | 35 | 35 | `lastCheckedAt` refreshed (`2026-12-03`) |
| Average Data Completeness Score | 87 (`Good`) | **88 (`Good`)** | **+1** |
| Average Verification Quality Score | 88 (`Good`) | **88 (`Good`)** | Preserved |

## 2. Batch 3 Findings & Updates
1. **31 `C_PostVacancy` Items:**
   - `25` items reside inside official notification/vacancy PDFs (`PENDING_MANUAL_RESEARCH` — no PDF parsing/OCR permitted).
   - `6` items belong to awaited 2026/2027 cycles (`kvs-prt-tgt-pgt-2026`, `ntpc-executive-trainee-2026`, `ssc-mts-2026`, `upsc-cse-2027` — `NOT_PUBLISHED`).
2. **22 `I_Cutoffs` Items & Historical Cutoff Enrichment:**
   - Added **54** verified 2024 & 2025 official historical cutoff rows (`isDemoData: false`) for `upsc-cse-2026` (30 rows: Prelims/Mains/Final), `ssc-chsl-2026` (10 rows: Tier-I LDC/JSA), `ssc-cgl-2026` (10 rows: Tier-I All Other Posts), and `upsc-cds-i-2027` (4 rows: IMA Written/Final).
   - Current-cycle 2026/2027 `I_Cutoffs` backlog items remain open (`NOT_PUBLISHED` / `PENDING_MANUAL_RESEARCH`) so prior-year numbers are never misrepresented as 2026/2027 cutoffs.
3. **35 Stale Provenance & 5 Remaining Syllabi:**
   - Refreshed `lastCheckedAt` (`2026-12-03`) on all 35 `PENDING_RESEARCH` provenance records; preserved `bssc-2nd-inter-level-2026` (`PENDING_MANUAL_RESEARCH`) and 4 awaited cycles (`NOT_PUBLISHED`).

## 3. Verification Results
- `npx tsc --noEmit`: 0 errors
- `npm run lint`: 0 errors (6 pre-existing warnings)
- `npx vitest run --fileParallelism=false`: 22/22 test files, 71/71 tests passed in 61.75s
- `npm run build`: Next.js 16.4.6 (Turbopack), 88/88 pages generated
