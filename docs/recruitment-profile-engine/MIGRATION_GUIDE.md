# DRPE Legacy Migration Guide

Existing hardcoded 8-tab recruitment profiles are converted on demand by `buildDrpeFromLegacyRecruitment()` (`src/features/recruitment-profile/lib/legacyAdapter.ts`).
- `RecruitmentDetailClient` (`/jobs/[slug]`) checks `/api/drpe/profiles/[slug]` and renders `<DynamicProfileRenderer />` when a published DRPE configuration exists, falling back cleanly to the legacy 8-tab view otherwise.
