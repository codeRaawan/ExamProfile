# Batch 11 — Backup & Restore Verification Report

**Status:** `VERIFIED`  
**Backup File:** `examprofile_pre_batch11.sql` (`2,944,134` bytes)  
**Isolated Restore Target:** Temporary database `examprofile_restore_test` (created, restored with `ON_ERROR_STOP=1`, verified, and dropped without touching `examprofile_dev`).

---

## 1. Restored Row Counts Verified

| Table | Restored Count |
| --- | --- |
| `User` | `1` |
| `UserProfile` | `1` |
| `UserApplication` | `3` |
| `Bookmark` | `0` |
| `StudentConfirmationResponse` | `0` |
| `Organization` | `11` |
| `Examination` | `22` |
| `Recruitment` | `23` |
| `RecruitmentPost` | `45` |
| `RecruitmentProfileConfiguration` | `23` |
| `OfficialSource` | `24` |
| `FieldProvenance` | `204` |
| `AuditLog` | `1379` |
