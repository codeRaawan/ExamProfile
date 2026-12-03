# EXAMPROFILE — BATCH 4 BASELINE REPORT

- **Branch:** `remediation/batch-4-cutoff-validation-backlog` (branched from `remediation/batch-3-vacancy-cutoff-provenance` at `8a4a75b`)
- **Stable Integration Checkpoint:** `integration/examprofile-p0-p4-stable` (`f4110ab`)
- **Pre-Batch-4 Backup:** `examprofile_pre_batch4.sql` (`1,366,813` bytes via `pg_dump`)
- **Prisma Migrations:** `6 migrations found in prisma/migrations` — `Database schema is up to date!`

## Baseline Schema & Workflow Compatibility
- `ProvenanceVerificationStatus` enum already supports the full manual verification lifecycle without schema migration:
  - `PENDING_RESEARCH` (Pending Manual Research)
  - `PENDING_VERIFICATION` (Submitted for Review)
  - `VERIFIED` (Approved)
  - `CORRECTION_REQUIRED` (Rejected -> returned to queue)
- `AdminPermission` already supports `RECRUITMENT_MANAGE` and `VERIFICATION_APPROVE` with organisation/examination scoping via `hasPermission()`.
