# Batch 10 — Performance & Image Optimization Comparison

**Branch:** `remediation/batch-10-seo-production-readiness`

---

## 1. Before / After Measurements

| Metric | Batch 9 Baseline | Batch 10 After | Notes |
| --- | --- | --- | --- |
| ESLint `@next/next/no-img-element` warnings | `2` (`src/app/page.tsx`, `ExamProfileLogo.tsx`) | `0` | Replaced with `next/image` (`<Image>` with explicit `width`/`height` and `unoptimized` for GIF) |
| Production build (`npm run build`) | `90` routes (`2.9s` compile, `6.9s` TS, `1.33s` SSG) | `92` routes (`9.2s` compile, `13.0s` TS, `1.97s` SSG) | Added `/robots.txt` and `/sitemap.xml` |
| Sitemap DB queries | N/A | `1` batched Prisma query | Zero N+1 queries |
| `/jobs/[slug]` metadata query | N/A | `1` `findRecruitmentBySlug` query (with `profileConfig` included) | Zero extra roundtrips |

## 2. Known Limitations

- Lighthouse Core Web Vitals (LCP/CLS/INP) against a live `next start` server were not separately benchmarked in this batch.
