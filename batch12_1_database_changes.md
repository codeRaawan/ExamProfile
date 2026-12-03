# ExamProfile — Batch 12.1 Database Changes

## 1. Backup & Migration
- **Pre-migration PostgreSQL Backup:** `examprofile_pre_batch12_1.sql` (`1,594,669` bytes).
- **Additive Migration:** `prisma/migrations/20261203181200_batch12_1_personalized_notifications/migration.sql`.
- **Preservation:** All existing `User`, `UserProfile`, `Recruitment`, `Bookmark`, `UserApplication`, and `UserNotification` records preserved.

## 2. Schema Additions (`prisma/schema.prisma`)
- **Enum `NotificationEventType`** (16 event types).
- **Model `RecruitmentNotificationEvent`** (`recruitmentId`, `organizationId`, `examinationId`, `eventType`, `title`, `message`, `sourceUrl`, `sourceVerificationStatus`, `changedField`, `oldValue`, `newValue`, `targetTab`, unique `dedupeKey`).
- **Model `CandidateNotification`** (`userId`, `eventId`, `isRead`, `readAt`, `reminderDedupeKey`, unique `(userId, eventId)`).
- **Dev Accounts Provisioned:** `admin.dev@examprofile.in` (`SUPER_ADMIN`) and `demo.candidate@examprofile.in` (`CANDIDATE` + `UserProfile` for `Aarav Kumar`).
