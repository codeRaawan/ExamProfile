# ExamProfile — Database Architecture (Stage 2)

## 1. Runtime & Persistence Stack

- **Database Engine:** PostgreSQL 17.12 (`postgres:17-alpine` container `examprofile-postgres` on `127.0.0.1:5432`, database `examprofile_dev`)
- **ORM & Client:** Prisma `6.19.3` (`prisma` + `@prisma/client`)
- **Server-Side Access Layer:**
  - [`src/lib/db/prisma.ts`](file:///d:/pro/ExamProfile/src/lib/db/prisma.ts): Singleton `PrismaClient` (`getPrismaClient()`), browser-bundle guard, `withDatabaseTransaction()`, and `verifyDatabaseConnection()`.
  - [`src/lib/db/errors.ts`](file:///d:/pro/ExamProfile/src/lib/db/errors.ts): `DatabaseError`, `mapPrismaError()`, `assertDatabaseUrlConfigured()`, `assertDevDatabaseTarget()`, and `sanitizeDatabaseUrlForLogs()`.
  - [`src/lib/db/repositories/`](file:///d:/pro/ExamProfile/src/lib/db/repositories/index.ts): Typed domain repositories (`organizations.ts`, `examinations.ts`, `recruitments.ts`, `imports.ts`).

## 2. Core Domain Hierarchy

```
Organization (1)
  └──< Examination (N)           [onDelete: Restrict]
         └──< Recruitment (N)    [onDelete: Restrict]
                ├──< RecruitmentPost (N)          [onDelete: Restrict]
                │      ├── PostSalary (0..1)
                │      ├── PostVacancy (0..1)
                │      ├── PostEligibilityRule (0..1)
                │      └──< PostCutoff (N)
                ├──< RecruitmentNotification (N)  [onDelete: Restrict]
                ├──< RecruitmentVacancy (N)
                ├──< EligibilityRule (N)
                ├──< RecruitmentStage (N)
                ├──< RecruitmentDate (N)
                ├──< RecruitmentCutoff (N)
                ├──< OfficialSource (N)
                └──< UserApplication (N)          [partial unique active index]
```

## 3. Stage 2 Preserved Boundaries

- Existing UI routes and `localStorage`-backed prototype workflows (`ExamProfileContext`, `src/data/*.ts`) remain untouched and operational.
- `DATABASE_URL` and `PrismaClient` are strictly server-only; browser bundles never import database credentials or Prisma.
