# ExamProfile — Batch 12 Public Website Audit

## 1. Verified Facts
- **Public Landing Page (`/`)**: Served via `src/app/page.tsx` and `src/components/landing/PublicLandingPage.tsx` to unauthenticated visitors; authenticated candidates redirect to `/dashboard`, admins redirect to `/admin`.
- **Navigation & Info Pages**: `/jobs`, `/eligibility`, `/calendar`, `/about`, `/contact`, `/settings/privacy`, `/terms`, `/login`, `/register` all resolve with HTTP 200 and zero console/server 500s.
- **Demo Credential Removal**: Zero demo login credentials, demo passwords, or Demo Admin Mode toggles appear in public UI (`settings/page.tsx` cleaned in Batch 11.5).
- **Branding**: `<BrandLogo />` (`src/components/branding/BrandLogo.tsx`) renders 10 locally verified official organisation logos (`public/branding/orgs/*`) and a neutral initials placeholder for `KVS` (`SOURCE_UNAVAILABLE`).

## 2. Automated Test Results
- `e2e/batch11-5-landing-routing-profile.spec.ts` verified `/` landing page, `/login?next=...` redirects, and absence of demo login banners.
- `e2e/batch11-6-mobile-and-branding.spec.ts` verified zero horizontal overflow across all 7 viewports (`320×720` to `1440×900`) on `/`, `/jobs`, `/jobs/ssc-cgl-2026`, `/login`, `/register`.
- `e2e/batch12-end-to-end-journeys.spec.ts` verified Journey E (landing -> footer links -> `/jobs` search -> `/jobs/ssc-cgl-2026`).
