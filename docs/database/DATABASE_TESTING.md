# ExamProfile — Database Testing Guide

## 1. Integration Test Suite

[`src/test/databaseFoundation.test.ts`](file:///d:/pro/ExamProfile/src/test/databaseFoundation.test.ts) runs in Vitest (`// @vitest-environment node`) against `examprofile_dev` and verifies:

1. Live PostgreSQL connection (`verifyDatabaseConnection()`).
2. `Organization -> Examination -> Recruitment` hierarchy & multiple cycles per examination.
3. Multiple `RecruitmentPost` and `RecruitmentNotification` records per recruitment.
4. `ImportJob`, `ImportFile`, and duplicate `(importJobId, fileChecksum)` rejection.
5. Append-only `VerificationRecord` history.
6. Foreign-key enforcement, `onDelete: Restrict` protection, and unique slug constraints.
7. `UserApplication` active duplicate prevention via the partial unique index (`WHERE "isArchived" = false`) while preserving archived history.
8. `withDatabaseTransaction()` rollback on error and seeded `ssc-cgl-2026` integrity.

## 2. Running Tests & Quality Checks

```powershell
npm test
npx tsc --noEmit
npm run lint
npm run build
```
