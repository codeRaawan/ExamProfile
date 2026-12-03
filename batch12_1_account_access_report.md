# ExamProfile — Batch 12.1 Account Access Report

## 1. Account A — Local Development Admin
- **Login Email:** `admin.dev@examprofile.in` (also preserves existing `you@examprofile.in`)
- **Role:** `SUPER_ADMIN`
- **Account Status:** `ACTIVE` (`emailVerifiedAt` verified)
- **Authentication Method:** `scrypt` password hash verified via `POST /api/auth/login` -> `httpOnly` `ep_session` cookie
- **Password Storage:** Stored locally in gitignored `.env.local` (`DEV_ADMIN_EMAIL`, `DEV_ADMIN_PASSWORD`); **never committed to git**
- **Verified Access:** `/admin`, `/admin/organizations`, `/admin/branding`, `/api/admin/*`

## 2. Account B — Local Development Demo Candidate
- **Login Email:** `demo.candidate@examprofile.in`
- **Role:** `CANDIDATE`
- **Account Status:** `ACTIVE` (`emailVerifiedAt` verified)
- **Profile Data:** `Aarav Kumar`, DOB `2000-05-14`, `OBC`, `Bihar`, `GRADUATE` (`B.Tech Computer Science`, `NIT Patna`), `CCC Certificate`, `100%` completeness
- **Password Storage:** Stored locally in gitignored `.env.local` (`DEV_CANDIDATE_EMAIL`, `DEV_CANDIDATE_PASSWORD`); **never committed to git**
- **Verified Access:** `/dashboard`, `/profile`, `/notifications`, `/applications`, `/eligibility`; blocked from `/admin` (`Admin authorization is required`)

## 3. Provisioning & Password Reset Instructions
- **Script:** `scripts/provision-dev-accounts.ts` (`npm run db:provision-dev`)
- **Production Guard:** Explicitly throws and exits when `NODE_ENV === "production"`.
- **How to Reset/Rotate Locally:** Run `npm run db:provision-dev` (or pass `DEV_ADMIN_PASSWORD=...` / `DEV_CANDIDATE_PASSWORD=...` env vars) to rotate hashes in PostgreSQL and update `.env.local`.
