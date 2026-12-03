# ExamProfile — Batch 12 Official Source Integrity Report

## 1. Source Traceability (Verified Facts)
- **OfficialSource Table:** `24` records across all `23` recruitments (`0` recruitments without sources; `0` `OfficialSource` records marked `ILLUSTRATIVE_DEMO`).
- **Manual Verification Queue (`/admin/verification-queue`):** Enforces submit -> reject -> resubmit -> approve workflow with `VerificationRecord` provenance history and `AuditLog` entries (`src/test/batch4ManualQueueAndCutoffs.test.ts`, `e2e/admin-manual-queue.spec.ts`).
- **Branding Source Provenance (`BrandingAsset`):**
  - `10` organisations (`SSC`, `UPSC`, `IBPS`, `SBI`, `RRB`, `BPSC`, `BSSC`, `CSBC`, `UPPSC`, `NTPC`) have `VERIFIED_OFFICIAL` local assets with recorded `sourceUrl` and `lastVerifiedAt` (`2026-12-03`).
  - `1` organisation (`KVS`) is honestly marked `SOURCE_UNAVAILABLE` and renders a neutral initials placeholder without any verified badge.
- **Pending Verification:** Automated PDF/OCR extraction is intentionally disabled; unverified or upcoming cycle figures remain subject to manual verification before official publication.
