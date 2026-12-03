# Visual Custom Tab Editor — Playwright Browser Report

**Spec File:** `e2e/visual-custom-tab-editor.spec.ts`  
**Full Suite Command:** `npx playwright test` (`workers: 1`, headless Chromium)  
**Result:** `7 passed (37.5s)` (`e2e/visual-custom-tab-editor.spec.ts` passed in `7.6s`)

---

## 1. End-to-End Flow Verified in Real Browser

1. Logged in as isolated `SUPER_ADMIN` and opened `/admin/studio/editor?cycle=<isolated-id>` at `1280x800`.
2. Created a custom tab via **`+ Tab`**, renamed it to `Physical Standards`, and edited slug to `physical-standards`.
3. Added a section (`+ Section`) and renamed it to `Height Requirements`.
4. Added a `text` component and entered `"Minimum height 170 cm for UR male candidates."`.
5. Added a `table` component, renamed column 1 to `Category`, and edited Row 1 cell to `UR Male`.
6. Verified **Live Profile Preview** updated immediately (`Height Requirements`, `Minimum height 170 cm`, `UR Male`).
7. Switched to **Canonical JSON**, verified sync, updated title to `Physical Standards JSON`, switched back to **Visual Editor**, and verified `Tab Title` updated to `Physical Standards JSON`.
8. Entered invalid JSON (`{ broken json `), verified warning banner (`Invalid JSON draft detected`), and verified `lastValidDoc` remained intact in Visual Editor (`Physical Standards JSON`).
9. Restored valid JSON, saved draft (`Saved draft v1 to PostgreSQL.`), verified `Version History (1)`, published (`Action "publish" succeeded`), reloaded page, and verified persistence with unrelated tabs (`Overview`, etc.) intact.
10. Verified zero horizontal overflow and zero HTTP 500s across `1280x800`, `1440x900`, `390x844`, and `360x800`.
