# BATCH 2 DATABASE INTEGRITY REPORT

- **Branch:** `remediation/batch-2-official-data-enrichment`
- **Backup Taken:** `examprofile_pre_batch2.sql` (`1,330,642` bytes via `pg_dump`)
- **Migrations (`npx prisma migrate status`):** 6 migrations applied; schema up to date.
- **Post-Batch-2 Counts:** 11 Organizations, 22 Examinations, 23 Recruitments, 45 Posts, 18 Syllabi, 24 OfficialSources, 204 FieldProvenance, 74 ResearchBacklogItems (`62` open, `12` verified), 69 DRPE Profile Versions.
- **Integrity Checks:** `p2DataIntegrity.test.ts` and `profileRegression23.test.ts` passed after Batch 1 and Batch 2; zero `ILLUSTRATIVE_DEMO` sources or cutoffs.
