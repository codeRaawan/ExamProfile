# ExamProfile — Entity Relationships & Constraints

## 1. Core & Recruitment Entities

| Model | Primary Key | Unique Constraints | Foreign Keys / Delete Behavior | Key Indexes |
| :--- | :--- | :--- | :--- | :--- |
| `Organization` | `id` (`cuid`) | `slug` | Parent of `Examination` | `isActive`, `type` |
| `Examination` | `id` (`cuid`) | `slug` | `organizationId -> Organization.id` (`Restrict`) | `organizationId`, `category`, `isActive` |
| `Recruitment` | `id` (`cuid`) | `slug` | `examinationId -> Examination.id` (`Restrict`) | `examinationId`, `status`, `year` |
| `RecruitmentNotification` | `id` (`cuid`) | `(recruitmentId, notificationNumber)` | `recruitmentId -> Recruitment.id` (`Restrict`) | `recruitmentId`, `publicationDate`, `notificationType` |
| `RecruitmentPost` | `id` (`cuid`) | `(recruitmentId, slug)` | `recruitmentId -> Recruitment.id` (`Restrict`) | `recruitmentId` |
| `PostCutoff` | `id` (`cuid`) | — | `recruitmentId -> Recruitment.id` (`Restrict`), `postId -> RecruitmentPost.id` (`SetNull`) | `(recruitmentId, postId, year)` |

## 2. Candidate Application Duplicate Prevention

- `UserApplication` enforces active uniqueness at the PostgreSQL level via a **partial unique index** in `prisma/migrations/20261202164334_stage2_database_foundation/migration.sql`:
  ```sql
  CREATE UNIQUE INDEX "UserApplication_active_user_recruitment_key"
  ON "UserApplication"("userId", "recruitmentId")
  WHERE "isArchived" = false;
  ```
- This prevents concurrent duplicate active applications for the same `(userId, recruitmentId)` while allowing multiple archived (`isArchived = true`) historical records.

## 3. CMS Import & Verification Entities

- **`ImportJob`**: Tracks `importType`, `operationType`, target `organizationId` / `examinationId` / `recruitmentId`, `initiatedBy`, `status`, file/record counters, and timestamps.
- **`ImportFile`**: Belongs to `ImportJob` (`onDelete: Cascade`), stores metadata, `fileChecksum`, validation/persistence statuses, and `@@unique([importJobId, fileChecksum])` to prevent duplicate file processing within a job.
- **`VerificationRecord`**: Append-only verification audit trail (`entityType`, `entityId`, `previousStatus`, `currentStatus`, `sourceUrl`, `sourceTitle`, `clauseReference`, `verifiedBy`, `verifiedAt`).
