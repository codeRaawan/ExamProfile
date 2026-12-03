# ExamProfile — Batch 12 Admin Panel, DRPE & Branding Audit

## 1. Admin RBAC (Verified Facts)
- **Server-Side Enforcement:** Every `/api/admin/*` route enforces `requireAdmin()` / `requireRole()` (`401` unauthenticated, `403` non-admin).
- **UI Role Gating:** `AppShell.tsx` hides `/admin` navigation from ordinary candidates (UI convenience only; server RBAC is the security boundary).
- **Audit Logging:** `AuditLog` table contains `1,500+` persisted entries covering org/exam/recruitment/DRPE/verification/branding mutations.

## 2. Organisation, Examination, DRPE Studio & Branding (Verified Facts)
- **Organisation & Examination Management:** `src/test/stage4OrgExam.test.ts` (3/3), `src/test/adminE2eWorkflow.test.ts` (1/1) verify CRUD, `onDelete: Restrict`, archiving, reactivation, and RBAC.
- **Recruitment Studio & Visual Custom Tab Editor:** `DrpeProfileBuilder.tsx` + Canonical JSON Editor operate on the same canonical DRPE document (`RecruitmentProfileConfig`), enforcing Zod schema validation, draft vs published separation, and verification gating. Verified by `src/test/visualCustomTabEditor.test.ts` (4/4), `src/test/drpeEngineDb.test.ts` (3/3), and `e2e/visual-custom-tab-editor.spec.ts`.
- **Official Branding Registry (`/admin/branding`):** Protected by `requireAdmin()`, validates MIME/magic-bytes, sanitizes SVG uploads, blocks SSRF URLs (`isSafeBrandingAssetPathOrUrl`), and preserves `SOURCE_UNAVAILABLE` status for `KVS`. Verified by `src/test/batch11_6BrandingAndMobile.test.ts` (5/5).
