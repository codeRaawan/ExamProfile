# Batch 9 — Public Profile Regression Report

**Branch:** `integration/examprofile-p0-p8-release-candidate`  
**Verification Sources:** Vitest (`profileRegression23.test.ts`, `p1DataArchitecture.test.ts`, `p2DataIntegrity.test.ts`, `uiRegressionRestoration.test.tsx`, `recruitmentDetail.test.tsx`) + Playwright (`e2e/public-profiles.spec.ts`, `e2e/smoke.spec.ts`)

---

## 1. Public Profiles Verified

| Profile / Scope | Verification Method | Result |
| --- | --- | --- |
| All `23` PostgreSQL recruitments (`publishedConfig`, salary, stages, sources) | `src/test/profileRegression23.test.ts` | Passed (`23/23` `PUBLISHED`) |
| `/jobs/ssc-cgl-2026` (all 11 tabs, Cutoffs, Syllabus, interactive Salary Calculator) | Playwright Chromium (`1280x800`, `1440x900`) | Passed (`5.9s`) |
| `/jobs/ssc-gd-constable-2026` (mobile layout, zero horizontal overflow) | Playwright Chromium (`390x844`, `360x800`) | Passed (`2.9s`) |
| `/` (root discovery & landing page) | Playwright Chromium (`1280x800`) | Passed (`1.7s`) |
| Custom DRPE tab creation, live preview & publishing | `e2e/visual-custom-tab-editor.spec.ts` | Passed (`10.3s`) |

## 2. Historical & Research Integrity Preserved

- All `30` verified UPSC CSE historical cutoffs and `24` `HISTORICAL_ONLY_UNVERIFIED` historical cutoffs remain accurately labelled without 2026 contamination.
- All `44` `PENDING_MANUAL_RESEARCH` and `18` `NOT_PUBLISHED` backlog items remain preserved.
