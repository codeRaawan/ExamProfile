# ExamProfile — Batch 11.5 Routing & Auth Audit

## 1. Public Landing Page & Demo Credential Removal
- **Public `/` (`src/app/page.tsx`, `src/components/landing/PublicLandingPage.tsx`)**:
  - Unauthenticated visitors receive the clean Public Landing Page (`Create Free Account`, `Login`, 8 Platform Features, 5-step How It Works, 4-tier Trust & Data Transparency, and Footer links to `/about`, `/contact`, `/settings/privacy`, `/terms`, `/login`, `/register`).
  - Zero demo credentials, demo passwords, Demo Admin Mode instructions, or prototype login notices appear in public UI.
- **Settings (`src/app/settings/page.tsx`)**:
  - Removed `"Enable Demo Admin Mode"` toggle and prototype admin instructions.
- **Lightweight Info Pages**:
  - Added `/about`, `/contact`, and `/terms` static pages linked from the public footer.

## 2. Auth-Aware Routing & Open-Redirect Protection
- **Authenticated `/` Redirect (`src/app/page.tsx`)**:
  - `<HomeAuthRouter>` inside `<Suspense>` inspects `getSessionFromCookies()`:
    - `ADMIN` / `SUPER_ADMIN` -> `redirect("/admin")`
    - Authenticated `CANDIDATE` -> `redirect("/dashboard")`
    - Unauthenticated -> renders `<PublicLandingPage />`
- **Protected Candidate Routes (`src/middleware.ts`, `src/components/auth/CandidateAuthGate.tsx`)**:
  - `src/middleware.ts` checks `ep_session` cookie presence on `/dashboard`, `/profile`, `/applications`, `/documents`, `/my-jobs`, `/workspace`, and `/settings` (excluding `/settings/privacy`), redirecting unauthenticated visitors to `/login?next=<encodedPath>`.
  - `CandidateAuthGate` enforces server-side `getSessionFromCookies()` validation inside `<Suspense>` on `/dashboard/layout.tsx` and `/profile/layout.tsx`.
  - Protected and admin routes set `Cache-Control: no-store, no-cache, must-revalidate, private`.
- **Open-Redirect Prevention (`src/lib/routing.ts`, `src/app/login/page.tsx`)**:
  - `isSafeRedirectPath()` rejects external URLs (`https://...`), protocol-relative (`//...`), backslashes (`/\...`), `@`, and auth loop targets (`/login`, `/register`, `/logout`).
  - Already-authenticated visitors to `/login` are redirected to `/admin` or `/dashboard`.
- **Logout (`src/components/layout/AppShell.tsx`)**:
  - Sign Out calls `POST /api/auth/logout` and navigates to `/`.
