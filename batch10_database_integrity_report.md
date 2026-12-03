# Batch 10 — Database & Application Integrity Report

**Branch:** `remediation/batch-10-seo-production-readiness`  
**PostgreSQL Backup:** `examprofile_pre_batch10.sql` (`2,879,708` bytes)  
**Prisma Schema & Migrations:** `npx prisma validate` passed; `6` migrations applied and up to date.

---

## 1. Live Relational & Provenance Counts (Read-Only Audit)

| Entity | Observed Count | Integrity Status |
| --- | --- | --- |
| `Organization` | `11` | Intact (`onDelete: Restrict`) |
| `Examination` | `22` | Intact (linked to `Organization`) |
| `Recruitment` | `23` | Intact (`23/23` `PUBLISHED` in `profileRegression23.test.ts`) |
| `RecruitmentPost` | `45` | Intact (linked to `Recruitment`) |
| `RecruitmentCutoff` | `54` (`0` `isDemoData`) | Intact (`30` verified + `24` `HISTORICAL_ONLY_UNVERIFIED`) |
| `OfficialSource` | `24` | Intact |
| `FieldProvenance` / `History` | `204` / `206` | Intact |
| `ResearchBacklogItem` | `62` `PENDING_RESEARCH` + `12` `VERIFIED` | Intact |
| `AuditLog` | `1284` | Intact (append-only) |
