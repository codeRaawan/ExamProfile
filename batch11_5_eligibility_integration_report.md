# ExamProfile — Batch 11.5 Deterministic Eligibility Integration Report

## 1. Engine Architecture (`src/lib/eligibilityEngine.ts`)
- Deterministic rule evaluation (zero AI/LLM inference) operating on `UserProfile` + normalized relations (`educations`, `qualifications`, `workExperiences`, `physicalProfile`, `defenceProfile`) against `Recruitment` & `EligibilityRule`.
- Preserves backward-compatible `overallStatus` (`ELIGIBLE | INELIGIBLE | POTENTIALLY_ELIGIBLE | INSUFFICIENT_INFORMATION`) while adding Batch 11.5 `classification`:
  - `ELIGIBLE`
  - `NOT_ELIGIBLE`
  - `CONDITIONALLY_ELIGIBLE`
  - `INSUFFICIENT_INFORMATION`
  - `PENDING_VERIFICATION` (when `recruitment.verificationStatus !== "VERIFIED"`)

## 2. Indian Exam Rule Coverage
- **Exact Age Calculation on Cutoff Date**: `calculateAgeOnDate(dateOfBirth, rule.ageReferenceDate)`.
- **Central vs State Category Relaxation**: State-level domicile-restricted exams (`BIHAR_STATE`, `OTHER_STATE_PSC`, `BPSC`) treat outside-domicile candidates as `UR` for age relaxation.
- **Ex-Serviceman Relaxation**: Applies ESM relaxation when `isExServiceman` is enabled.
- **Pursuing / Result Awaited Qualifications**: Evaluates `PURSUING` / `RESULT_AWAITED` candidates conditionally (`POTENTIALLY_ELIGIBLE` / `CONDITIONALLY_ELIGIBLE`) instead of hard-failing.
- **Special / Skill / Physical Matching**: Matches `hasCccCertificate`, `qualifiedExams` (CTET, GATE), typing speeds, and `physicalProfile.heightCm`.
- **Missing Field Deep Links**: Populates `missingFields` with `/profile?step=...` links for direct profile completion.
