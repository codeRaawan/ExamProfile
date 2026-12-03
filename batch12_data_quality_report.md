# ExamProfile — Batch 12 Recruitment Data Quality Report

## 1. PostgreSQL Dataset Snapshot (Read-Only Audit)
- **Organisations:** `11`
- **Examinations:** `22`
- **Recruitments:** `23` (`23` `VERIFIED`, `0` `ILLUSTRATIVE_DEMO`)
- **Posts:** `45`
- **Vacancy Rows:** `33`
- **Cutoff Rows:** `54` (`0` marked `isDemoData: true`)
- **Syllabi:** `18`
- **Official Sources:** `24` (`0` marked `ILLUSTRATIVE_DEMO`)
- **Branding Assets:** `11` (`10` `VERIFIED_OFFICIAL`, `1` `SOURCE_UNAVAILABLE`)

## 2. Data Quality Findings & Recommended Corrections
1. **Missing Relational Organisation/Examination Links:** `0` (`0` missing org, `0` missing exam).
2. **Recruitments with `totalVacancies = 0` (`4` cycles):** Upcoming/awaiting notification cycles where exact vacancy counts are pending official notification release. *Recommendation:* Update via Admin Recruitment Management when official vacancy notices are published.
3. **Recruitments Without Relational Syllabi (`5` cycles):** `ssc-mts-2026`, `upsc-cse-2027`, `bssc-2nd-inter-level-2026`, `ntpc-executive-trainee-2026`, `kvs-prt-tgt-pgt-2026`. *Recommendation:* Attach structured `Syllabus` records via Admin Studio.
4. **Recruitments Without Historical Cutoffs (`19` cycles):** `4` cycles have `54` cutoff rows; `19` cycles have `0` cutoff rows awaiting verified official cutoff PDFs. *Recommendation:* Submit official cutoff PDFs through `/admin/verification-queue`.
