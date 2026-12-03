# Batch 7 — Playwright Environment Report

**Project:** ExamProfile  
**Branch:** `remediation/batch-7-browser-and-data-audit`  
**Status:** OPERATIONAL

---

## 1. Environment & Installation Summary

- **Node.js:** `v26.13.0`
- **npm:** `10.9.0`
- **Package Installed:** `@playwright/test` (`npm install -D @playwright/test --legacy-peer-deps`)
  - `--legacy-peer-deps` was used to resolve an optional peer dependency conflict between `vitest@5.1.2` (`@types/node`) and `@types/node@^20`.
- **Browser Binary Installed:** Chromium v1255 (`Chrome for Testing 159.0.8154.6`) via `npx playwright install chromium`.
- **Independence from Chrome Remote Debugging:** Playwright launches its own managed headless Chromium instance without depending on an existing Chrome `DevToolsActivePort` session.

## 2. Configuration (`playwright.config.ts`)

- `testDir`: `"./e2e"`
- `workers`: `1` (sequential execution to prevent PostgreSQL fixture contention)
- `baseURL`: `"http://localhost:3000"`
- `screenshot`: `"only-on-failure"`
- `trace`: `"retain-on-failure"`
- `vitest.config.ts` scope: `include: ["src/**/*.test.{ts,tsx}"]` (automatically excludes `e2e/` from Vitest unit/integration runs).

## 3. E2E Test Suite Coverage

| Spec File | Scope | Result |
| --- | --- | --- |
| `e2e/smoke.spec.ts` | Root landing page `/` smoke check | Passed (1.7s) |
| `e2e/admin-manual-queue.spec.ts` | Unauth 401 guard, authenticated SUPER_ADMIN search, submit, approve, reject, mobile `390x844` & `360x800` overflow | Passed (2 tests: 3.7s, 3.3s) |
| `e2e/public-profiles.spec.ts` | `/jobs/ssc-cgl-2026` (`1280x800` & `1440x900`), `/jobs/ssc-gd-constable-2026` (`390x844` & `360x800`), `/admin` (`1280x800`) | Passed (3 tests: 7.9s, 2.9s, 1.4s) |

**Total:** 6 passed in `24.7s` (`npx playwright test`).
