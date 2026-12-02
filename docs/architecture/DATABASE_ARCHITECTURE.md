# ExamProfile — Database Architecture

## Schema Location
`prisma/schema.prisma` (45+ models & enums targeting PostgreSQL).

## Core Entity Relationships

```
Organization (1) ────< (N) Examination
Examination (1)  ────< (N) Recruitment
Recruitment (1)  ────< (N) RecruitmentVacancy
                 ────< (N) EligibilityRule
                 ────< (N) RecruitmentStage
                 ────< (N) RecruitmentDate
                 ────< (N) RecruitmentCutoff
                 ────< (N) OfficialSource
                 ────< (N) RecruitmentPost
                 ────< (N) NotificationVersion
                 ────< (N) UserApplication
                 ────< (N) Bookmark

RecruitmentPost (1) ─── (0..1) PostSalary
                    ─── (0..1) PostVacancy
                    ─── (0..1) PostEligibilityRule
                    ───< (N)   PostCutoff
```

## Constraints & Integrity
- Unique slugs on `Organization.slug`, `Examination.slug`, `Recruitment.slug`, and `@@unique([recruitmentId, slug])` on `RecruitmentPost`.
- Unique user-cycle constraints: `@@unique([userId, recruitmentId])` on `Bookmark`, `UserWatchlist`, `UserPostPreference`, and `ExamCentre`.
- Unique event deduplication: `OfficialRecruitmentEvent.eventFingerprint @unique`.
- Indexed lookups on `[recruitmentId, postId, year]`, `[userId, reminderDate]`, `[entityType, entityId]`, and `[applicationId]`.

## Identified Schema Gaps for Stage 2
1. Add explicit `prisma` models for `RecruitmentNotification` (with `notificationType` enum: `ORIGINAL`, `CORRIGENDUM`, `VACANCY_REVISION`, etc.), `ImportJob`, `ImportFile`, and `VerificationRecord` (currently represented in TypeScript/localStorage only).
2. Add `@@unique([userId, recruitmentId])` on `UserApplication` to enforce duplicate-application prevention at the database level.
3. Add `portalUrl`, `headquarters`, `contactInfo`, `logoUrl`, `isActive`, `verificationStatus` columns to `Organization` in `prisma/schema.prisma` to match `src/types/examprofile.ts`.
