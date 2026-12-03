# ExamProfile — Batch 12.1 Security Audit

## 1. Account & Provisioning Security
- `scripts/provision-dev-accounts.ts` enforces `process.env.NODE_ENV !== "production"`.
- Passwords are hashed with `scrypt` (`hashPassword`), verified with `verifyPassword`, and stored locally only in gitignored `.env.local` (zero plaintext passwords committed to git).

## 2. Notification Ownership & API Security
- `GET/PATCH /api/v1/me/notifications` and `PATCH /api/v1/me/notifications/[id]` derive `userId` strictly from `requireApiUser()` (session cookie), never trusting client-supplied `userId`.
- Single-notification updates filter by `{ id, userId: auth.userId }` so one candidate cannot read or modify another candidate's notifications.
- `/notifications` is protected by `src/middleware.ts` and `CandidateAuthGate` (`redirectPath="/notifications"`), returning `Cache-Control: no-store, no-cache, must-revalidate, private`.
