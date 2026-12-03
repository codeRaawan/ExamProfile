# Batch 9 — Performance Audit Report

**Branch:** `integration/examprofile-p0-p8-release-candidate`  
**Build Tooling:** Next.js 16.4.6 (Turbopack)

---

## 1. Measured Observations & Architecture Review

- **Production Build & Prerendering (`npm run build`):**
  - Compiled in `4.6s`, TypeScript check `6.3s`, generated `90` static/partial-prerendered routes in `1.6s`.
  - Dynamic routes (`/jobs/[slug]`, `/jobs/[slug]/posts/[postSlug]`) use Next.js Partial Prerendering (`◐`) with server-streamed PostgreSQL data.
- **Database & API Loading:**
  - Repository queries use targeted Prisma `include` / `select` projections and `Promise.all` parallel lookups (`getDrpeConfigurationByRecruitmentId`, `getManualQueue`).
  - `DrpeProfileBuilder.tsx` includes `latestRecIdRef` stale-request protection so rapid cycle switching discards outdated responses without redundant state overwrites.
- **DRPE Payload & Client Rendering:**
  - `drpeValidator.ts` enforces a `512 KB` payload cap, max `25` tabs, max `30` sections/tab, max `25` components/section, max `500` table rows, and max nesting depth `4`.
  - `DrpeProfileBuilder.tsx` uses `useMemo` for `validation`, `activeTab`, `activeSection`, and `activeComponent`.
- **Known Limitations:**
  - `eslint` reports 2 `@next/next/no-img-element` warnings (`src/app/page.tsx`, `src/components/ui/ExamProfileLogo.tsx`) where `<img>` is used instead of `next/image`.
  - Lighthouse Core Web Vitals (LCP/CLS/INP) against a live production `next start` server were not separately benchmarked in this batch.
