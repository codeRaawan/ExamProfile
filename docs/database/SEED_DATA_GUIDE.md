# ExamProfile — Seed Data Guide

## 1. Overview

[`prisma/seed.ts`](file:///d:/pro/ExamProfile/prisma/seed.ts) migrates the existing TypeScript demonstration datasets in `src/data/` into PostgreSQL (`examprofile_dev`) without modifying the original source files.

## 2. Source-to-Database Mapping

| Source File | Target Models |
| :--- | :--- |
| `src/data/organizations.ts` (`ORGANIZATIONS`) | `Organization` (11 records) |
| `src/data/examinations.ts` (`EXAMINATIONS`) | `Examination` (22 records) |
| `src/data/recruitments.ts` (`RECRUITMENTS`) | `Recruitment` (23), `RecruitmentNotification` (23), `RecruitmentVacancy`, `EligibilityRule`, `RecruitmentStage`, `RecruitmentDate`, `RecruitmentCutoff`, `OfficialSource` |
| `src/data/posts.ts` (`RECRUITMENT_POSTS`, `POST_CUTOFFS`) | `RecruitmentPost` (9), `PostSalary` (9), `PostVacancy` (9), `PostEligibilityRule` (9), `PostCutoff` (13) |
| `src/data/examinationIntelligence.ts` (`SYLLABI`, `PREVIOUS_YEAR_PAPERS`) | `Syllabus` (2), `SyllabusSubject`, `SyllabusTopic`, `PreviousYearPaper` (4) |
| `src/data/defaultUser.ts` | `UserProfile` (1), `UserDocumentMetadata` (7), `UserApplication` (3) |

## 3. Idempotency & Demo Distinction

- All seeded recruitment records retain `isDemoData = true` and `verificationStatus = ILLUSTRATIVE_DEMO`.
- `npm run db:seed` can be executed repeatedly without creating duplicate organisations, examinations, recruitments, posts, notifications, or active applications.
- `assertDevDatabaseTarget()` prevents seeding against non-development databases.
