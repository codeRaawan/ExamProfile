# ExamProfile — Backend Audit Status

**Branch:** `remediation/batch-10-seo-production-readiness`  
**Status:** `REMEDIATED WITH INFRASTRUCTURE LIMITATIONS`

| Finding | Original Problem & Root Cause | Fix Implemented | Classification |
| --- | --- | --- | --- |
| 4. PostgreSQL Integration (`CRITICAL`) | `/api/v1/me/applications` lacked `POST`; `/api/v1/me/confirmations` returned synthetic response without DB write. | Connected `/api/v1/me/applications`, `/api/v1/me/confirmations`, and `/api/v1/me/watchlist` to PostgreSQL via Prisma transactions, Zod validation, and ownership checks. | Fully implemented and tested |
| 5. Login & Registration (`MISSING`) | Auth pages/routes needed full verification. | Verified `/login`, `/register`, `/api/auth/*`, PBKDF2 hashing, HTTP-only cookies, duplicate email protection, and session expiration/rotation. | Fully implemented and tested |
| 7. User Data in `localStorage` (`MEDIUM`) | Authoritative user state needed PostgreSQL backing. | Authoritative user applications, watchlists, confirmations, and profile data persist in PostgreSQL; only non-sensitive UI preferences remain in `localStorage`. | Fully implemented and tested |
| 8. Background Monitoring (`MISSING`) | Only manual `/api/monitoring/check` existed. | Implemented `POST /api/monitoring/cron` (`MONITORING_CRON_SECRET`, concurrency locks, bounded batch, `SourceCheckLog` + `MonitoredOfficialSource` updates). | Implemented but awaiting infrastructure |
| 9. Code Hygiene & Images (`MINOR`) | Unused `RecruitmentStatusBadge`, `_omit`, and `<img>` elements. | Removed unused imports/variables and migrated `<img>` to `next/image` (`0` img warnings). | Fully implemented and tested |


## Batch 11 Append — Monitoring Lock & Backup Restoration Verification
- Upgraded `POST /api/monitoring/cron` to use an atomic PostgreSQL row-level lock (`MonitoredOfficialSource.updateMany`) with 5-minute stale-lock recovery and bounded retry (`src/test/batch11MonitoringAndIntegration.test.ts`).
- Verified backup restoration (`examprofile_pre_batch11.sql`, `2,944,134` bytes) into isolated `examprofile_restore_test` (`exit 0`, all 13 core table counts verified).

## Batch 11.5 Update
- Added additive migration `20261203153000_batch11_5_candidate_master_profile` extending `UserProfile` and `UserEducation` and adding `UserQualification`, `UserWorkExperience`, `UserPhysicalProfile`, `UserDefenceProfile`, and `UserLanguageSkill`.
- Updated `/api/profile` (`GET`, `PATCH`, `PUT`) with transactional child-record synchronization and deterministic `computeMasterProfileCompleteness`.

## Batch 11.6 Update
- Added `BrandingAsset` model (`organizationId` / `examinationId` unique FKs) and seeded 11 branding records (`10` `VERIFIED_OFFICIAL`, `1` `SOURCE_UNAVAILABLE` for KVS).
- Added `GET/PATCH /api/admin/branding` and `POST /api/admin/branding/upload` with `AuditLog` tracking.

## Batch 12 Audit Summary
- Verified `11` organisations, `22` examinations, `23` recruitments, `45` posts, `33` vacancies, `54` cutoffs, `18` syllabi, `24` official sources, and `11` branding assets in PostgreSQL.
- Verified isolated `pg_dump` -> `psql -v ON_ERROR_STOP=1` restore on `examprofile_restore_test`.

## Batch 12.1 Update
- Added `NotificationEventType`, `RecruitmentNotificationEvent`, and `CandidateNotification` (`20261203181200_batch12_1_personalized_notifications`).
- Wired `detectAndPublishRecruitmentChanges()` into `PATCH /api/admin/recruitments/[id]` and `generateSubscribedDeadlineReminders()` into `POST /api/monitoring/cron`.
