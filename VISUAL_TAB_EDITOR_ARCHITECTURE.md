# Visual Custom Tab Editor — DRPE Architecture Findings

**Branch:** `feature/studio-visual-custom-tab-editor`  
**Base Commit:** `03e9eb6` (`integration/examprofile-p0-p7-release-candidate`)  
**Scope:** Phase A architectural inspection of the existing Dynamic Recruitment Profile Engine (DRPE)

---

## 1. Canonical DRPE Configuration Structure

Defined in `src/features/recruitment-profile/schemas/drpeSchema.ts`:

- **Document (`DrpeProfileDocument`):**
  - `schemaVersion`: `"1.0.0"`
  - `profile`: `{ recruitmentId, title, description?, status }` (`DRAFT | VALIDATING | PENDING_REVIEW | VERIFIED | PUBLISHED | CORRECTION_REQUIRED | ARCHIVED`)
  - `layout`: `{ tabs: DrpeTab[] }` (`1..25` tabs)
  - `data`: `Record<string, unknown>`
  - `sources`: `DrpeSource[]`
  - `metadata?`: `{ importMode?, createdAt?, updatedAt? }`

- **Tab (`DrpeTab`):**
  - `id`: `drpeIdSchema` (`^[a-z0-9][a-z0-9-_]*$`, max 80, unique within profile)
  - `title`: `string` (`1..80`, safeText)
  - `slug`: `drpeIdSchema` (unique within profile)
  - `icon`: `SUPPORTED_LUCIDE_ICONS` (23 supported icons, default `"file-text"`)
  - `description?`, `badge?`: optional safeText
  - `order`: `int (0..999)`
  - `visible`: `boolean` (default `true`)
  - `enabled`: `boolean` (default `true`)
  - `sections`: `DrpeSection[]` (`0..30`)
  - `metadata?`: `Record<string, string | number | boolean>`

- **Section (`DrpeSection`):**
  - `id`: `drpeIdSchema` (unique across the profile)
  - `title`: `string` (`1..160`, safeText)
  - `description?`: optional safeText
  - `order`: `int (0..999)`
  - `visible`: `boolean`
  - `components`: `DrpeComponent[]` (`0..25`)
  - `sections?`: recursive nested `DrpeSection[]` (max depth `4`)
  - `sourceRef?`, `verificationStatus?`, `metadata?`

---

## 2. Supported DRPE Component Types (`APPROVED_COMPONENT_TYPES`)

All 13 component types in `drpeSchema.ts` & `registry.tsx`:
1. `hero` (`title`, `subtitle?`, `badge?`, `highlights?`, `visible`)
2. `stat_cards` (`title?`, `items: [{ label, value, hint?, tone? }]`, `visible`)
3. `text` (`title?`, `paragraphs: string[] (min 1)`, `visible`)
4. `table` (`title?`, `columns: [{ key, label, align, format }] (min 1)`, `rows: Record<string, string|number|boolean|null>[]`, `emptyMessage?`, `visible`)
5. `data_grid` (`title?`, `items: [{ label, value, subtext? }] (min 1)`, `visible`)
6. `post_list` (`title?`, `posts: [{ postId?, slug?, postName, department?, payLevel?, vacancies?, summary?, href? }]`, `visible`)
7. `accordion` (`title?`, `items: [{ id?, heading, body, defaultOpen? }] (min 1)`, `visible`)
8. `category_breakdown` (`title?`, `categories: [{ code, label?, count }] (min 1)`, `visible`)
9. `timeline` (`title?`, `events: [{ label, dateText, status, note? }] (min 1)`, `visible`)
10. `notice` (`title`, `message`, `severity`, `sourceUrl?`, `visible`)
11. `document_list` (`title?`, `documents: [{ title, docType?, url, publishedAt?, verificationStatus? }]`, `visible`)
12. `comparison` (`title?`, `subjects: string[] (min 2)`, `criteria: [{ label, values }] (min 1)`, `visible`)
13. `nested_sections` (`title?`, `note?`, `visible`)

Note: There is no separate `"heading"` component type in `APPROVED_COMPONENT_TYPES`; headings are represented via `hero.title` or each component's `title` and section `title`. Only the 13 schema-approved types are exposed.

---

## 3. Validation, Rendering, Persistence & Import Architecture

- **Validation (`drpeValidator.ts`):** `validateDrpeDocument(input)` checks JSON syntax, 512KB limit, Zod schema, duplicate tab IDs, duplicate tab slugs, duplicate section IDs, nesting depth (`<= 4`), and unresolved `sourceRef` warnings.
- **Rendering (`DynamicProfileRenderer.tsx`):** Renders visible/enabled tabs sorted by `order`, sections sorted by `order` (with `previewMode` showing hidden tabs/sections with badges), and components via `DrpeComponentRenderer`.
- **Persistence & Versioning (`/api/admin/drpe/profiles/[recruitmentId]`):** `PUT` saves draft + increments `concurrencyVersion` + appends `RecruitmentProfileVersion`; `POST` executes `submit_review`, `verify`, `publish`, `rollback` with RBAC and audit logging.
- **Custom Tab Import (`/admin/studio/import` + `importEngine.ts`):** Uses `ADD_TAB` / `UPDATE_TAB` / `DELETE_TAB` with `targetTabId` so unrelated tabs remain untouched.

---

## 4. Synchronization & Compatibility Design

- **Single Source of Truth:** `jsonText` remains the canonical serialized DRPE document, paired with a `lastValidDocument` ref/state so that invalid JSON edits in the raw JSON editor never corrupt the last valid canonical configuration or crash the Visual Editor.
- **Unknown/Extra Properties:** Visual mutations use `structuredClone(lastValidDoc)` (preserving any compatible metadata/data/sources fields) rather than reconstructing a stripped document.
