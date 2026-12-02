# ExamProfile — Database Audit

## ORM & Schema Status
- **Schema File:** `prisma/schema.prisma` (PostgreSQL datasource, `prisma-client-js` generator).
- **Runtime Status:** `prisma` and `@prisma/client` are **not** installed in `package.json`, and no `prisma/migrations/` folder exists yet.

## Hierarchy Verification
The schema **does** support the core hierarchy:
- `Organization` → `Examination` (`organizationId` FK, `onDelete: Cascade`)
- `Examination` → `Recruitment` (`examinationId` FK, `onDelete: Cascade`)
- `Recruitment` → `RecruitmentVacancy`, `EligibilityRule`, `RecruitmentStage`, `RecruitmentDate`, `RecruitmentCutoff`, `OfficialSource`, `UserApplication`, `Bookmark`
- `RecruitmentPost` → `PostSalary`, `PostVacancy`, `PostEligibilityRule`, `PostCutoff`

## Identified Schema Issues
1. **Missing Prisma Models:** `RecruitmentNotification`, `ImportJob`, `ImportFile`, and `VerificationRecord` exist in TypeScript/CMS workflows but are not yet defined as Prisma models.
2. **Missing Unique Constraint on `UserApplication`:** `UserApplication` lacks `@@unique([userId, recruitmentId])` in `prisma/schema.prisma` (duplicate prevention is currently enforced in TypeScript only).
3. **Missing Foreign Keys on `RecruitmentPost`:** `RecruitmentPost.recruitmentId` is indexed but lacks a `@relation` foreign key to `Recruitment`.
4. **Field Drift on `Organization` & `Examination`:** New fields added in `src/types/examprofile.ts` (`portalUrl`, `headquarters`, `contactInfo`, `isActive`, `verificationStatus`) need corresponding columns in `prisma/schema.prisma`.
