# ExamProfile — Batch 11.5 Data Privacy & Ownership Report

## 1. Session-Derived Ownership & Isolation
- `GET /api/profile`, `PATCH /api/profile`, and `PUT /api/profile` authenticate strictly via `requireCandidate()` (`getSessionFromCookies()`).
- Client-supplied `userId` is never accepted; all child records (`UserEducation`, `UserQualification`, `UserWorkExperience`, `UserLanguageSkill`, `UserPhysicalProfile`, `UserDefenceProfile`) are scoped to `profile.id` owned by `user.id`.

## 2. Sensitive Field Protection & Caching
- Candidate category, PwBD percentage/type, EWS validity, physical/medical attributes, and document readiness are never exposed on public endpoints or landing pages.
- `/api/profile` responses include `Cache-Control: no-store, no-cache, must-revalidate, private`.
- Protected candidate routes and `/admin/*` routes receive `Cache-Control: no-store, no-cache, must-revalidate, private` via `src/middleware.ts`.
- All text inputs on `/api/profile` are sanitized via `sanitizeTextInput()` and validated with strict Zod schemas before transactional PostgreSQL writes.
