# Batch 10 — Public Website & Visual Editor Regression Report

**Branch:** `remediation/batch-10-seo-production-readiness`  
**Playwright Suite:** `9 passed (50.5s)` (`workers: 1`, Chromium)

---

## 1. Core Public Recruitment Profiles Verified (Desktop `1280x800` & Mobile `390x844`)

| Slug | HTTP Status | Tabs & Profile Render | Mobile Overflow (`390x844`) |
| --- | --- | --- | --- |
| `/jobs/ssc-cgl-2026` | `200` | Passed (`11` tabs + Salary Calculator) | None |
| `/jobs/ssc-gd-constable-2026` | `200` | Passed (`390x844` & `360x800`) | None |
| `/jobs/rrb-alp-2026` | `200` | Passed | None |
| `/jobs/rrb-ntpc-graduate-2026` | `200` | Passed | None |
| `/jobs/upsc-cse-2026` | `200` | Passed | None |
| `/jobs/bihar-police-constable-2026` | `200` | Passed | None |
| `/jobs/bpsc-tre-4-teacher-2026` | `200` | Passed | None |

## 2. Visual Custom Tab Editor & Admin Queue Regression

- `e2e/visual-custom-tab-editor.spec.ts` passed (`9.3s`): Create tab, rename, slug validation, section/text/table editing, bidirectional JSON sync, invalid JSON resilience, Save Draft, Version History (`v1`), Publish, Reload, and zero mobile overflow (`390x844`, `360x800`).
- `e2e/admin-manual-queue.spec.ts` passed (unauth `401` + `SUPER_ADMIN` workflow).
