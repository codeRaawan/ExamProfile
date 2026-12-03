# ExamProfile — Batch 12.1 Notification Event & Source Audit

## 1. Source Verification Guard
- `publishRecruitmentNotificationEvent()` rejects any event where `sourceVerificationStatus !== "VERIFIED"` (`UNVERIFIED_SOURCE`).
- Unchanged values (`oldValue === newValue`) are ignored (`UNCHANGED_VALUE`).
- Duplicate events are blocked via `RecruitmentNotificationEvent.dedupeKey` (`DUPLICATE_EVENT`).

## 2. Change Detection & Scheduled Reminders
- `PATCH /api/admin/recruitments/[id]` snapshots `before` vs `after` and calls `detectAndPublishRecruitmentChanges()` for verified `applicationEnd`, `totalVacancies`, `examDateText`, and `CANCELLED` transitions.
- `POST /api/monitoring/cron` calls `generateSubscribedDeadlineReminders()` for active `VERIFIED` recruitments within 7 days of `applicationEnd` using `dedupeKey = reminder:DEADLINE:<id>:<date>:<1d|3d|7d>`.
- *Infrastructure Note:* Scheduled execution relies on external cron calling `/api/monitoring/cron` with `MONITORING_CRON_SECRET` (pending production cron configuration).
