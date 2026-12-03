# Batch 8 — Playwright Release-Candidate Browser Regression Report

**Branch:** `integration/examprofile-p0-p7-release-candidate`  
**Command:** `npx playwright test` (`workers: 1`, headless Chromium)  
**Result:** `6 passed (23.0s)` — `exit 0`

---

## 1. Routes & Viewports Verified

| Route | Viewports | Verified Behaviors | Result |
| --- | --- | --- | --- |
| `/` | `1280x800` | Root landing page renders cleanly without runtime errors | Passed (1.9s) |
| `/jobs/ssc-cgl-2026` | `1280x800`, `1440x900` | All 11 profile tabs, Cutoffs, Syllabus, interactive Salary Calculator | Passed (6.5s) |
| `/jobs/ssc-gd-constable-2026` | `390x844`, `360x800` | Mobile layout rendering, zero horizontal overflow | Passed (3.1s) |
| `/admin` | `1280x800` | Admin dashboard renders cleanly without HTTP 500 | Passed (1.9s) |
| `/admin/verification-queue` | `1280x800`, `390x844`, `360x800` | Unauthenticated `401` guard (`3.6s`), authenticated `SUPER_ADMIN` search/submit/approve/reject + mobile zero overflow (`3.6s`) | Passed (2 tests) |

## 2. Release-Candidate Browser Gate Checks

- **Horizontal overflow:** None on desktop (`1280x800`, `1440x900`) or mobile (`390x844`, `360x800`).
- **Uncaught browser exceptions / HTTP 500s:** None.
- **Authentication & RBAC:** Unauthenticated `/admin/verification-queue` enforced `401`; `SUPER_ADMIN` workflow succeeded with isolated fixtures.
- **Generated artifacts:** Playwright output (`test-results/`) is now ignored in `.gitignore`.
