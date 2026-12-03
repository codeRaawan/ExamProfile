# ExamProfile — Batch 12.1 Notification Architecture

## 1. Database Models (`prisma/schema.prisma`)
- **`NotificationEventType` (16 event types):** `NEW_RECRUITMENT_NOTIFICATION`, `APPLICATION_START_DATE_ANNOUNCED`, `APPLICATION_DEADLINE_CHANGED`, `APPLICATION_DEADLINE_EXTENDED`, `APPLICATION_DEADLINE_APPROACHING`, `VACANCY_UPDATED`, `ELIGIBILITY_UPDATED`, `EXAM_DATE_ANNOUNCED`, `EXAM_DATE_CHANGED`, `ADMIT_CARD_AVAILABLE`, `ANSWER_KEY_AVAILABLE`, `RESULT_DECLARED`, `CUTOFF_UPDATED`, `SYLLABUS_UPDATED`, `OFFICIAL_NOTICE_ADDED`, `RECRUITMENT_CANCELLED`.
- **`RecruitmentNotificationEvent`:** Stores recruitment-level verified event (`recruitmentId`, `organizationId`, `examinationId`, `eventType`, `title`, `message`, `sourceUrl`, `sourceVerificationStatus`, `changedField`, `oldValue`, `newValue`, `targetTab`, unique `dedupeKey`).
- **`CandidateNotification`:** Per-user delivery state (`userId`, `eventId`, `isRead`, `readAt`, `reminderDedupeKey`) with `@@unique([userId, eventId])` preventing duplicate delivery.

## 2. Service & API Layer
- `src/lib/notifications/personalizedNotifications.ts`: Subscription evaluation, preference filtering, verified event publishing, change detection, and deadline reminder generation.
- `GET/PATCH /api/v1/me/notifications` and `PATCH /api/v1/me/notifications/[id]`: Session-scoped feed, mark-read, mark-all-read, and preference updates.
- `src/app/notifications/page.tsx` & `src/app/notifications/layout.tsx`: Protected Claymorphism notification feed + preferences UI.
