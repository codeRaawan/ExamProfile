# DRPE BACKWARD COMPATIBILITY REPORT

## 1. Compatibility Requirements Checked
- **Dynamic Tab & Section Order**: `RecruitmentDetailClient.tsx` iterates `publishedDrpe.layout.tabs` filtered by `visible && enabled` and sorted by `order` **first**, preserving every custom tab's exact `id`, `title`, `icon`, `badge`, and section hierarchy via exported `DrpeSectionTree`.
- **Custom Tabs Preserved**:
  - `ssc-cgl-2026`: `Typing & CPT (Qualifying)`
  - `ssc-gd-constable-2026`: `Physical (PET/PST)`
  - `rrb-alp-2026`: `Selection & Medical`
  - `kvs-prt-tgt-pgt-2026`: `Cadres & Pay`
  - `ntpc-executive-trainee-2026`: `Eligibility & GATE`
  - `sbi-junior-associate-2026`: `Exam & LPT`
  - `sbi-po-2026`: `3-Phase Selection`
  - `upsc-cds-i-2027`: `Written & SSB`
  - `rrb-ntpc-graduate-2026`: `CBT-1 & CBT-2`
  - `ibps-clerk-xv-2026` & `ibps-po-xv-2026`: `Prelims & Mains`
  - `bpsc-tre-4-teacher-2026`: `Class-wise Posts`
  - `bihar-police-constable-2026`: `2026 Cycles`
  - `bssc-2nd-inter-level-2026`: `Major Posts`
- **Draft Isolation & Versioning**:
  - Public `/api/drpe/profiles/[slug]` continues to read only `profileConfig.publishedConfig`, never `draftConfig`.
  - `<DynamicProfileRenderer>` remains unchanged for `/admin/studio/editor` live preview and `src/test/drpeRenderer.test.tsx`.
  - Existing `RecruitmentProfileVersion` history and rollback workflows (`src/test/drpeEngineDb.test.ts`) remain intact.
