# Batch 7 — Public Profile & Admin Dashboard Browser Report

**Spec File:** `e2e/public-profiles.spec.ts` (and `e2e/smoke.spec.ts`)  
**Execution Mode:** Real headless Chromium via `@playwright/test` (`workers: 1`)

---

## 1. Routes & Viewports Tested

| Route | Viewports | Verified Interactions & Checks | Outcome |
| --- | --- | --- | --- |
| `/` | `1280x800` | Root page load & smoke check | Passed (1.7s) |
| `/jobs/ssc-cgl-2026` | `1280x800`, `1440x900` | All profile tabs rendered, Cutoffs tab, Syllabus tab, Salary Calculator interaction | Passed (7.9s) |
| `/jobs/ssc-gd-constable-2026` | `390x844`, `360x800` | Mobile layout rendering & zero horizontal overflow | Passed (2.9s) |
| `/admin` | `1280x800` | Admin dashboard rendering | Passed (1.4s) |

## 2. Summary

- All 4 public/admin browser checks passed with zero console/runtime blockers in headless Chromium.
- Responsive layouts at desktop (`1280x800`, `1440x900`) and mobile (`390x844`, `360x800`) rendered cleanly.
