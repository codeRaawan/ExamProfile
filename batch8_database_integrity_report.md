# Batch 8 — Database & Migration Integrity Report

**Branch:** `integration/examprofile-p0-p7-release-candidate`  
**Database:** PostgreSQL (`examprofile_dev` on `localhost:5432`, container `examprofile-postgres`)  
**Prisma Validation:** `npx prisma validate` -> `The schema at prisma\schema.prisma is valid` (`exit 0`)  
**Migration Status:** `npx prisma migrate status` -> `6 migrations found in prisma/migrations`, `Database schema is up to date!` (`exit 0`)

---

## 1. Migration Inventory (`prisma/migrations`)

1. `20261202164334_stage2_database_foundation`
2. `20261202165555_stage3_auth_rbac_user_foundation`
3. `20261202170823_stage4_organisation_examination`
4. `20261202172738_dynamic_recruitment_profile_engine`
5. `20261203001700_p1_recruitment_syllabus_relations`
6. `20261203004500_p3_source_provenance_freshness`

- **Duplicate migrations:** None.
- **Missing migrations:** None.
- **Conflicting enum definitions / destructive drops:** None.

---

## 2. Live PostgreSQL Inventory vs. Expected Baseline

| Entity / Table | Expected Baseline | Live PostgreSQL Count | Status / Explanation |
| --- | --- | --- | --- |
| `Organization` | `11` | `11` | Exact match |
| `Examination` | `22` | `22` | Exact match |
| `Recruitment` | `23` | `23` | Exact match |
| `RecruitmentPost` | `45` | `45` | Exact match |
| `Syllabus` | `18` | `18` | Exact match |
| `RecruitmentCutoff` | `54` | `54` (`0` demo cutoffs) | Exact match (`isDemoData = false` for all 54) |
| `PostCutoff` | — | `1` | Preserved |
| `OfficialSource` | `24` | `24` | Exact match |
| `ResearchBacklogItem` (open `PENDING_RESEARCH`) | `62` | `62` (`+12 VERIFIED` = `74` total) | Exact match (`44` manual queue + `18` `NOT_PUBLISHED`) |
| `FieldProvenance` | — | `204` (`168 VERIFIED`, `35 PENDING_RESEARCH`, `1 PENDING_VERIFICATION`) | Preserved |
| `FieldProvenanceHistory` | — | `206` | Preserved |
| `AuditLog` | — | `1192` | Preserved |
