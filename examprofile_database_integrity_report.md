# EXAMPROFILE — DATABASE & MIGRATION INTEGRITY REPORT

- **Database:** PostgreSQL 17 (`examprofile-postgres`, `127.0.0.1:5432`, `examprofile_dev`)
- **Migration Status (`npx prisma migrate status`):** 6 migrations found in `prisma/migrations`; **Database schema is up to date!**

## 1. Applied Migrations (`prisma/migrations`)
1. `20261202164334_stage2_database_foundation`
2. `20261202165555_stage3_auth_rbac_user_foundation`
3. `20261202170823_stage4_organisation_examination`
4. `20261202172738_dynamic_recruitment_profile_engine`
5. `20261203001700_p1_recruitment_syllabus_relations`
6. `20261203004500_p3_source_provenance_freshness`

## 2. Live PostgreSQL Table Counts (Non-Destructive Inspection)
| Table / Model | Count | Notes |
| :--- | :---: | :--- |
| `Organization` | 11 | Active parent organizations |
| `Examination` | 22 | Linked to organizations |
| `Recruitment` | 23 | All 23 cycles intact |
| `RecruitmentPost` | 45 | 100% 1:1 with `PostSalary` (45), `PostVacancy` (45), `PostEligibilityRule` (45) |
| `RecruitmentDate` | 57 | Cycle-specific dates |
| `RecruitmentStage` | 61 | Cycle-specific selection stages |
| `RecruitmentCutoff` | 0 | Clean (`isDemoData: true` count = 0) |
| `PostCutoff` | 1 | Relational post-level cutoff |
| `Syllabus` | 7 | Linked to exams/recruitments |
| `OfficialSource` | 24 | Zero `ILLUSTRATIVE_DEMO` sources (`demoSources = 0`) |
| `FieldProvenance` | 204 | Field-level provenance tracking intact |
| `FieldProvenanceHistory` | 204 | Corrigendum/history tracking intact |
| `ResearchBacklogItem` | 74 | Research backlog preserved |
| `RecruitmentProfileConfiguration` | 23 | All 23 `PUBLISHED` |
| `RecruitmentProfileVersion` | 69 | Version history preserved |
| `AuditLog` | 968 | Complete audit trail preserved |
| `User` | 1 | Admin/user accounts preserved |

No destructive migrations are pending and no database reset occurred.
