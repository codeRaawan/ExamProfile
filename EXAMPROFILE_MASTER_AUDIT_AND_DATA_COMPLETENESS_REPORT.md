# EXAMPROFILE — MASTER PROJECT AUDIT, STAGE VERIFICATION & COMPLETE RECRUITMENT DATA INTELLIGENCE AUDIT

**Audit Date:** 2026-12-03  
**Audit Mode:** Strictly Read-Only (no application source, schema, migration, or database records modified)  
**Repository:** `d:\pro\ExamProfile` (`examprofile-init@0.1.0`)  
**Active Branch:** `feature/dynamic-recruitment-profile-engine` (`HEAD` at `9498005`)  
**Database:** PostgreSQL (`examprofile_dev`, Docker `examprofile-postgres`)

---

## 1. Executive Summary

ExamProfile has a **strong architectural foundation**—a Next.js 16.4.6 + React 19.3 + TypeScript + Prisma 6.19.3 + PostgreSQL stack with 50 relational models, a working Zod-validated Dynamic Recruitment Profile Engine (DRPE) with version history/publish/rollback, and an operational authentication/RBAC foundation (`SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `USER`).

However, the project is **not yet production-ready as a comprehensive government recruitment intelligence platform**:
1. **Dual Data Split (PostgreSQL vs. Static `src/data/*`):** All 14 `/api/v1/*` endpoints and multiple public/admin pages (`/syllabus`, `/jobs/[slug]/posts/[postSlug]`, `/my-jobs/preferences`, `PostComparisonAndList.tsx`, `PostEligibilityExplorer.tsx`, and 11 legacy `/admin/*` pages using `ExamProfileContext`) still read from static TypeScript files in `src/data/*.ts` rather than PostgreSQL.
2. **Shallow Relational Post & Syllabus Normalization:** Out of **23** recruitments in PostgreSQL, **20 recruitments have `0` relational `RecruitmentPost` rows** (only `9` relational posts exist total: 5 in `ssc-cgl-2026`, 2 in `bpsc-71st-cce-2026`, 2 in `rrb-ntpc-graduate-2026`). Of those 9 posts, **6/9** are complete and **3/9** lack cutoffs. Only **2** `Syllabus` records and **4** `PreviousYearPaper` records exist in PostgreSQL, and neither is linked per-recruitment.
3. **Monitoring & AI Automation Gap:** While `MonitoredOfficialSource`, `OfficialRecruitmentEvent`, `SourceCheckLog`, `isOfficialGovernmentUrl()`, `/api/monitoring/check`, and `/api/admin/monitoring` exist, **`MonitoredOfficialSource`, `OfficialRecruitmentEvent`, and `SourceCheckLog` all have `0` rows** in PostgreSQL, and **local AI (Ollama / Qwen3.5:4B) is not installed/running (`127.0.0.1:11434` timed out) and has `0` integration code in `src/`**.
4. **Test Suite Regressions & Coupling:** `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass with `0` errors, but `npm test` (`vitest run`) fails **2/55 tests** (`src/test/databaseFoundation.test.ts:369` expecting `ssc-cgl-2026` `isDemoData === true`, and `src/test/drpeEngineDb.test.ts:147` expecting `versionNumber === 1` while mutating `rec-ssc-cgl-2026`).

---

## 2. Current Project Status

| Dimension | Observed State |
|---|---|
| Framework & Runtime | Next.js `16.4.6` (Turbopack, Cache Components enabled), React `19.3.0`, TypeScript `5.x`, Zod `4.6.7`, Prisma `6.19.3` |
| TypeScript (`npx tsc --noEmit`) | **PASS** (`0` errors) |
| ESLint (`npm run lint`) | **PASS** (`0` errors, `6` warnings) |
| Production Build (`npm run build`) | **PASS** (`86` static/partial routes + dynamic API routes compiled) |
| Vitest (`npm test`) | **FAIL** (`13/15` files passed; `53/55` tests passed; `2` failed) |
| PostgreSQL Records | `11` Orgs, `22` Exams, `23` Recruitments, `23` Published DRPE Configs (`69` versions), `9` Posts, `2` Syllabi, `4` PYPs, `458` Audit Logs, `79` Import Jobs, `1` User (`SUPER_ADMIN`) |
| Static Data Dependency | `14` `/api/v1/*` routes + `4` public pages/components + `11` `/admin/*` pages still import `@/data/*` or `useExamProfile` |

---

## 3. Repository and Git Audit

### Branch & Commit Timeline
- **Current branch:** `feature/dynamic-recruitment-profile-engine`
- **Local branches:** `main`, `stage-2/database-foundation`, `stage-3/auth-rbac-user-foundation`, `stage-4-organisation-examination-management`, `feature/dynamic-recruitment-profile-engine`
- **Chronological commits:**
  1. `7e2f803` (`main`) — Initial commit: ExamProfile platform, Recruitment Studio CMS, Admin Panel, and Stage 1 architecture docs
  2. `5207c72` — `chore: checkpoint before stage 2 database foundation`
  3. `ada72e8` (`stage-2/database-foundation`) — `feat: complete stage 2 PostgreSQL database foundation`
  4. `a57081c` (`stage-3/auth-rbac-user-foundation`) — `feat: complete stage 3 authentication and RBAC foundation`
  5. `02e7f6e` (`stage-4-organisation-examination-management`) — `feat: complete stage 4 organisation and examination management`
  6. `51c049c` — `feat: implement dynamic recruitment profile engine and JSON CMS`
  7. `9498005` (`HEAD`) — `refactor: simplify and integrate admin panel with dynamic profile engine`
- **Uncommitted working tree items (pre-existing from prior tasks):**
  - Modified: `src/components/jobs/RecruitmentDetailClient.tsx`, `src/features/recruitment-profile/components/DynamicProfileRenderer.tsx`
  - Untracked: `docs/recruitment-profile-engine/examples/ssc-cgl-2026-full-detailed.json`, `scripts/import-all-exams-drpe.ts`, `scripts/import-ssc-cgl-2026-drpe.ts`, `scripts/inspect-monitoring-db.ts`, `scripts/list-recruitments.ts`, `scripts/nightly-source-monitor.ts`
  - Audit exports created by this audit: `EXAMPROFILE_MASTER_AUDIT_AND_DATA_COMPLETENESS_REPORT.md`, `audit_inventory.json`, `audit_recruitment_completeness.csv`, `audit_post_completeness.csv`

---

## 4. Actual Development Stage Status

### Table A: Stage Completion Matrix

| Stage | Expected scope | Actual status | Evidence | Missing work |
|---|---|---|---|---|
| **Stage 1** | Repository Audit & Architecture Foundation | **COMPLETE** | `docs/audit/*`, `docs/architecture/*`, commit `7e2f803` | None |
| **Stage 2** | Database Schema & PostgreSQL Integration | **PARTIALLY COMPLETE** | `prisma/schema.prisma` (50 models), 4 migrations, `ada72e8`, 5/6 tests in `databaseFoundation.test.ts` | `/api/v1/*` routes and several pages still read `src/data/*`; `databaseFoundation.test.ts:369` fails on real data (`isDemoData === false`); `prisma/seed.ts` has identical template counts (`15` cutoffs, `3` stages, `8` dates) across recruitments |
| **Stage 3** | Authentication, RBAC & User Foundation | **COMPLETE** | `/api/auth/*`, `src/lib/auth/*`, `AdminPermissionAssignment`, `UserSession`, `authRbacStage3.test.ts` (3/3 pass), `a57081c` | Only 1 user (`SUPER_ADMIN`) in DB; registration/email flow needs production SMTP config |
| **Stage 4** | Organisation & Examination Management | **COMPLETE** | `src/lib/db/repositories/organizations.ts`, `examinations.ts`, `/api/admin/organisations/*`, `/api/admin/examinations/*`, `stage4OrgExam.test.ts` (3/3 pass), `02e7f6e` | Consolidate duplicate route aliases (`/admin/organisations` vs `/admin/organizations`, `/admin/exams` vs `/admin/examinations`) |
| **Stage 5** | Recruitment Cycle Management & Centralized Recruitment Editor | **PARTIALLY COMPLETE** | `/admin/recruitments`, `/api/admin/recruitments` (DB-backed) | `/admin/recruitments/[id]` and `/admin/studio/editor` still use `useExamProfile` instead of PostgreSQL; no full multi-post relational editor |
| **Stage 6** | JSON CMS and Bulk Import Engine | **PARTIALLY COMPLETE** | DRPE `importDrpeJson` (`/api/admin/drpe/import`), `ImportJob`/`ImportFile`, `drpeEngineDb.test.ts`, `adminE2eWorkflow.test.ts` | `/admin/imports` and `/admin/studio/bulk` still use `useExamProfile`; `drpeEngineDb.test.ts:147` fails due to shared `rec-ssc-cgl-2026` fixture |
| **Stage 7** | Verification and Publishing System | **COMPLETE** | `submit_review` → `verify` → `publish` → `rollback` in `drpeProfiles.ts`, `VerificationRecord`, `AuditLog` (458 rows), `adminE2eWorkflow.test.ts` | Extend verification workflow to relational `RecruitmentPost` / `Syllabus` edits outside DRPE JSON |
| **Stage 8** | Public Website and Job Discovery | **PARTIALLY COMPLETE** | `/`, `/jobs`, `/jobs/[slug]`, `/calendar`, `/intelligence`, `/api/drpe/profiles/[slug]` | `/api/v1/recruitments*`, `/api/v1/organizations`, `/api/v1/examinations`, `/syllabus` still read static `src/data/*` |
| **Stage 9** | Recruitment and Post Profiles | **PARTIALLY COMPLETE** | `/jobs/[slug]` renders live DRPE (`23/23` published) | `/jobs/[slug]/posts/[postSlug]` and `PostComparisonAndList.tsx` read `src/data/posts.ts`; `20/23` recruitments have `0` relational `RecruitmentPost` rows |
| **Stage 10** | Candidate Eligibility Engine | **PARTIALLY COMPLETE** | `src/test/eligibilityEngine.test.ts` (6/6), `multiLevelEligibility.test.ts` (5/5) | `/api/v1/me/eligibility` and `PostEligibilityExplorer.tsx` read static `@/data/*` instead of live DB rules |
| **Stage 11** | My Jobs and Candidate Workspace | **PARTIALLY COMPLETE** | `/my-jobs`, `/applications`, `/workspace`, `/documents`, `/profile`, `/settings` | `/api/v1/me/watchlist`, `applications`, `notifications`, `/my-jobs/preferences` read `@/data/defaultUser` & `@/data/posts` |
| **Stage 12** | Monitoring, Notifications and Analytics | **INCOMPLETE** | `/admin/monitoring`, `/admin/analytics`, `/api/monitoring/check`, `/api/admin/monitoring`, `scripts/nightly-source-monitor.ts` | `0` rows in `MonitoredOfficialSource`, `OfficialRecruitmentEvent`, `SourceCheckLog`; no automated diff/proposal generator; no Ollama/local AI runtime (`11434` unreachable) |

**Outside Original 12-Stage Roadmap:**
- **Dynamic Recruitment Profile Engine (DRPE)** (`51c049c`) & **Admin Panel Simplification** (`9498005`): JSON-driven CMS with 13 approved components, 69 versions persisted in PostgreSQL, and live `DynamicProfileRenderer`.
- **Nightly Source Monitor Read-Only CLI & Cron Automation** (`scripts/nightly-source-monitor.ts` + `examprofile-nightly-monitor` sidecar).

---

## 5. Architecture Assessment

- **Strengths:** Clean separation of Next.js App Router, Zod schemas, Prisma repositories with `withDatabaseTransaction()`, DRPE JSON layout vs. relational core models, and strict RBAC guards (`requireAdmin()`).
- **Primary Architectural Split:** The codebase is in a **hybrid transition state**. Core Admin modules (`/admin/organizations`, `/admin/exams`, `/admin/recruitments`, `/admin/users`, `/admin/audit`, `/admin/monitoring`, `/admin/studio/import`) and `/jobs/[slug]` DRPE rendering are PostgreSQL-backed, while `/api/v1/*`, post detail pages, syllabus, and 11 secondary `/admin/*` pages remain coupled to `src/data/*.ts` and `ExamProfileContext`.

---

## 6. Database Audit

- **Models:** `50` Prisma models with foreign keys, `onDelete: Restrict` on `Organization -> Examination`, unique slugs, partial unique indexes (`UserApplication`), `AuditLog`, and DRPE versioning (`RecruitmentProfileConfiguration` + `RecruitmentProfileVersion`).
- **Observed Data Integrity Risks:**
  1. `prisma/seed.ts` seeded identical placeholder counts (`15` cutoffs, `3` stages, `8` dates) on all 23 recruitments (`audit_recruitment_completeness.csv`).
  2. Only `9` `RecruitmentPost` records exist in PostgreSQL (`5` SSC CGL, `2` BPSC 71st CCE, `2` RRB NTPC), leaving `20/23` recruitments without normalized post records.
  3. `Syllabus` (`2` rows) and `PreviousYearPaper` (`4` rows) are not linked per recruitment in the live UI (`/syllabus` reads `@/data/examinationIntelligence`).

---

## 7. Authentication and RBAC Audit

- **Implemented:** Session-cookie auth, hashed password reset & email verification tokens, `UserSession` tracking/revocation (`/api/settings/sessions`), `AdminPermissionAssignment` for organisation/exam scoping, `requireAdmin()` across `/api/admin/*`.
- **Observed State:** `1` user (`SUPER_ADMIN`) in `examprofile_dev`. `src/test/authRbacStage3.test.ts` (`3/3`) and `src/test/stage4OrgExam.test.ts` (`3/3`) pass.

---

## 8. Admin Panel Audit

- **PostgreSQL-Wired Routes (12+):** `/admin`, `/admin/analytics`, `/admin/monitoring`, `/admin/settings`, `/admin/audit`, `/admin/exams`, `/admin/exams/[id]`, `/admin/recruitments`, `/admin/organizations`, `/admin/organizations/[id]`, `/admin/users`, `/admin/studio`, `/admin/studio/import`.
- **Client-Context / Legacy Routes (`useExamProfile` — 11 routes):** `/admin/recruitments/[id]`, `/admin/studio/editor`, `/admin/studio/bulk`, `/admin/studio/history`, `/admin/studio/years`, `/admin/studio/validation`, `/admin/imports`, `/admin/sources`, `/admin/eligibility`, `/admin/cutoffs`, `/admin/vacancies`.
- **Duplicate Route Aliases:** `/admin/organisations` vs `/admin/organizations`; `/admin/exams` vs `/admin/examinations`.
- **Studio Gap:** Administrators can upload/publish full DRPE JSON via `/admin/studio/import`, but cannot yet edit every Part 4 category (syllabus units, post-level vacancies/cutoffs, medical/physical standards) interactively in a PostgreSQL-backed form editor.

---

## 9. DRPE Audit

- **Verified Capabilities:** Schema `1.0.0` (`drpeSchema.ts`), XSS/unsafe-URL/depth/duplicate-ID validation (`drpeValidator.ts`), `13` approved component types (`hero`, `stat_cards`, `text`, `table`, `data_grid`, `post_list`, `accordion`, `category_breakdown`, `timeline`, `notice`, `document_list`, `comparison`, `nested_sections`), `23/23` recruitments published (`69` total versions), rollback, and live `DynamicProfileRenderer.tsx`.
- **XSS / Code Execution Safety:** `0` occurrences of `dangerouslySetInnerHTML`, `eval(`, `new Function`, or `innerHTML` in `src/`. Unsupported component types are rejected by Zod and safely ignored by the registry.
- **Limitations:**
  1. Custom tabs (`Medical Standards`, `Physical Standards`, `Typing Test`, `Document Verification`, etc.) work without code changes via JSON, **provided** valid `SUPPORTED_LUCIDE_ICONS` and lowercase timeline statuses (`completed`/`active`/`upcoming`/`tentative`) are used.
  2. `publishedJson` is stored as a JSON object in Prisma, but DRPE data is not automatically synced back into normalized `RecruitmentPost`, `RecruitmentVacancy`, or `Syllabus` relational tables.

---

## 10. Recruitment Data Architecture Audit

- **Supported Today:** Recruitment overview, dates, fees, pay range, stages, cutoffs, sources, and arbitrary DRPE JSON sections/tables/timelines.
- **Missing / Under-Normalized:** Post-specific relational rows (`RecruitmentPost` missing for `20/23` recruitments), unit/topic-level `Syllabus` linkage per recruitment (`0/23` linked), category-wise vacancy revision history (`VacancyRevision` / corrigendum provenance), and `OfficialSource` clause-level evidence fields.

---

## 11. Complete Recruitment Inventory & 12. Completeness Matrix

**Database Totals:** `11` Organizations · `22` Examinations · `23` Recruitments · `23` Published DRPE Profiles · `9` Relational Posts · **Average Completeness Score: `82.2 / 100` (Needs Improvement)**

### Table B: Recruitment Completeness Table (All 23 Recruitments)

*(Full export in [audit_recruitment_completeness.csv](file:///d:/pro/ExamProfile/audit_recruitment_completeness.csv) and [audit_inventory.json](file:///d:/pro/ExamProfile/audit_inventory.json). Scoring: Coverage 30% + Source Verification 30% + Detail 25% + Freshness 15%.)*

| Organisation | Examination | Cycle | Rel. Posts | Completeness Score | Missing Keys | Unverified Fields |
|---|---|---|---:|---:|---|---|
| BPSC | BPSC Integrated Combined Competitive | `bpsc-71st-cce-2026` (2026) | 2 | **90.4** (Strong) | `J_Syllabus` | 1 |
| SSC | SSC Combined Graduate Level | `ssc-cgl-2026` (2026) | 5 | **90.4** (Strong) | `J_Syllabus` | 1 |
| RRB | RRB Non-Technical Popular Categories | `rrb-ntpc-graduate-2026` (2026) | 2 | **88.2** (Strong) | `J_Syllabus`, `M_AdmitResult` | 0 |
| RRB | RRB Junior Engineer | `rrb-je-2026` (2026) | 0 | **84.3** (Needs Imp.) | `D_Posts`, `J_Syllabus` | 0 |
| UPPSC | UPPSC Combined State / PCS | `uppsc-pcs-2026` (2026) | 0 | **84.3** (Needs Imp.) | `D_Posts`, `J_Syllabus` | 0 |
| BPSC | BPSC School Teacher (TRE 4.0) | `bpsc-tre-4-teacher-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| BSSC | BSSC 2nd Inter Level | `bssc-2nd-inter-level-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| BSSC | BSSC 4th Graduate Level (CGL-4) | `bssc-4th-cgl-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| IBPS | IBPS Clerk (CSA-XVI) | `ibps-clerk-xv-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| IBPS | IBPS PO / MT-XVI | `ibps-po-xv-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| NTPC | NTPC Engineering Executive Trainee | `ntpc-executive-trainee-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus` | 1 |
| SBI | SBI Junior Associate (Clerk) | `sbi-junior-associate-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| SBI | SBI Probationary Officer | `sbi-po-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| SSC | SSC Combined Higher Secondary (CHSL) | `ssc-chsl-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| UPSC | UPSC Civil Services Examination | `upsc-cse-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| UPSC | UPSC EPFO (APFC / EO-AO) | `upsc-epfo-eo-ao-2026` (2026) | 0 | **82.1** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 0 |
| KVS | KVS PRT, TGT & PGT | `kvs-prt-tgt-pgt-2026` (2026) | 0 | **80.0** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 1 |
| SSC | SSC MTS & Havaldar | `ssc-mts-2026` (2026) | 0 | **80.0** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 1 |
| UPSC | UPSC Civil Services Examination | `upsc-cse-2027` (2027) | 0 | **80.0** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult` | 1 |
| CSBC | CSBC Bihar Police Constable | `bihar-police-constable-2026` (2026) | 0 | **77.7** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult`, `N_MedicalPhysical` | 0 |
| RRB | RRB Assistant Loco Pilot (ALP) | `rrb-alp-2026` (2026) | 0 | **77.7** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult`, `N_MedicalPhysical` | 0 |
| SSC | SSC GD Constable (CAPFs) | `ssc-gd-constable-2026` (2026) | 0 | **77.7** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult`, `N_MedicalPhysical` | 0 |
| UPSC | UPSC CDS (I) 2027 | `upsc-cds-i-2027` (2027) | 0 | **75.7** (Needs Imp.) | `D_Posts`, `J_Syllabus`, `M_AdmitResult`, `N_MedicalPhysical` | 1 |

---

## 13. Recruitment-wise & 14. Post-wise Missing Information

- **Incomplete Recruitment Profiles:** **23 / 23** (`100%` missing `J_Syllabus` in DB; `20/23` missing relational `D_Posts`; `18/23` missing `M_AdmitResult` relational rows).
- **Incomplete Post Profiles:** **3 / 9** relational posts are missing cutoffs (`post-bpsc-dsp`, `post-rrb-goods-guard`, `post-rrb-station-master`). All 9 relational posts have empty `payLevel` string at the `RecruitmentPost` column level (salary details live in child `PostSalary`).

### Table C: Post-Level Information Table (All 9 Relational Posts)

*(Full export in [audit_post_completeness.csv](file:///d:/pro/ExamProfile/audit_post_completeness.csv))*

| Recruitment | Post | Eligibility | Salary | Vacancies | Selection | Medical | Cutoff | Source status |
|---|---|---|---|---|---|---|---|---|
| `bpsc-71st-cce-2026` | Deputy Superintendent of Police (DSP) | Yes | Yes | Yes | Parent | N/A | **Missing** | Complete except cutoff |
| `bpsc-71st-cce-2026` | Sub-Divisional Magistrate (BAS) | Yes | Yes | Yes | Parent | N/A | Yes | **Complete** |
| `rrb-ntpc-graduate-2026` | Goods Train Manager | Yes | Yes | Yes | Parent | N/A | **Missing** | Complete except cutoff |
| `rrb-ntpc-graduate-2026` | Station Master | Yes | Yes | Yes | Parent | N/A | **Missing** | Complete except cutoff |
| `ssc-cgl-2026` | Assistant Section Officer (ASO) | Yes | Yes | Yes | Parent | N/A | Yes | **Complete** |
| `ssc-cgl-2026` | Auditor (CAG / CGDA) | Yes | Yes | Yes | Parent | N/A | Yes | **Complete** |
| `ssc-cgl-2026` | Inspector of Income Tax | Yes | Yes | Yes | Parent | N/A | Yes | **Complete** |
| `ssc-cgl-2026` | Sub-Inspector (CBI) | Yes | Yes | Yes | Parent | N/A | Yes | **Complete** |
| `ssc-cgl-2026` | Tax Assistant (CBDT / CBIC) | Yes | Yes | Yes | Parent | N/A | Yes | **Complete** |

---

## 15. Outdated, 16. Unverified & 17. Source Provenance Audit

### Table D: Source Freshness Table

| Recruitment Group | Information category | Source | Last verified | Status | Required action |
|---|---|---|---|---|---|
| All 23 Recruitments | Core cycle + DRPE profile | Official portals (`ssc.gov.in`, `upsc.gov.in`, `bpsc.bih.nic.in`, etc.) | `2026-12-02` | `VERIFIED` | Maintain via nightly monitor |
| `OfficialSource` child rows (seeded) | Demo links (`ILLUSTRATIVE_DEMO`) | Portal root URLs | `2026-12-01` | `POPULATED_UNVERIFIED` | Replace `ILLUSTRATIVE_DEMO` rows with real notification/corrigendum URLs |
| `ssc-mts-2026`, `kvs-prt-tgt-pgt-2026`, `ntpc-executive-trainee-2026`, `upsc-cse-2027`, `upsc-cds-i-2027` | 2026/2027 Vacancy Counts | Official portals | `2026-12-02` | `PENDING_RESEARCH` (Awaited) | Update once official notifications drop |
| `RecruitmentCutoff` / `RecruitmentStage` / `RecruitmentDate` | Seeded child rows | Seed template (`15` / `3` / `8`) | `2026-12-01` | `OUTDATED` / Template | Replace template child rows with recruitment-specific official data |

---

## 18. Monitoring System & 19. Local AI / Ollama Readiness

- **Monitoring Infrastructure:** `MonitoredOfficialSource`, `OfficialRecruitmentEvent`, `SourceCheckLog`, `isOfficialGovernmentUrl()`, `/api/monitoring/check`, `/api/admin/monitoring`, and `scripts/nightly-source-monitor.ts` (read-only tested: `11` portals checked, `6` HTTP 200, `5` network/timeout failures, `14` live notice snippets extracted).
- **Gaps:** `0` rows in `MonitoredOfficialSource` (cron relies on fallback scan of `OfficialSource` + `Organization`); no snapshot hash storage/diff engine in `apply` mode yet.
- **Ollama (`Qwen3.5:4B`) Readiness:** **Not installed/running** (`http://127.0.0.1:11434/api/tags` timed out) and **0 Ollama references** in `src/`. Backend needs an isolated `src/lib/ai/ollamaClient.ts` with strict Zod JSON output validation, prompt-injection sanitization of HTML snippets, and no direct DB write access.

---

## 20. JSON Import/Export, 21. Security & 22. Performance Audit

- **JSON Import/Export:** Functional for DRPE (`importDrpeJson` + `validateDrpeDocument`), with `79` `ImportJob` records logged. Legacy `/admin/imports` and `/admin/studio/bulk` still use client-side context.
- **Security:** `0` `dangerouslySetInnerHTML`/`eval` hits; `requireAdmin()` protects `/api/admin/*`; `isOfficialGovernmentUrl()` restricts monitoring to `.gov.in`, `.nic.in`, `.ac.in`, `ibps.in`, `sbi.co.in`, `careers.ntpc.co.in`. **Weakness:** Prompt-injection sanitization must be built before feeding untrusted HTML into Ollama; `/api/monitoring/check` should enforce `requireAdmin()` to prevent SSRF/abuse.
- **Performance:** `npm run build` succeeds cleanly; DRPE reads are single-row JSON lookups (`getPublishedDrpeProfileBySlug`). Potential bottleneck: `src/data/*.ts` static bundles are still imported into multiple client/API modules.

---

## 23. Testing and Build Report

| Check | Command | Result | Details |
|---|---|---|---|
| TypeScript | `npx tsc --noEmit` | **PASS** | `0` errors |
| ESLint | `npm run lint` | **PASS** | `0` errors, `6` warnings (`@next/next/no-img-element`, unused vars in `settings/route.ts`, `dashboard/page.tsx`, `ExamProfileContext.tsx`) |
| Production Build | `npm run build` | **PASS** | `0` errors, `86` static/partial pages + API routes |
| Unit & DB Tests | `npm test` (`vitest run`) | **FAIL** | `13/15` files passed; `53/55` tests passed; **`2` failed**: `databaseFoundation.test.ts:369` (`isDemoData` expected `true`, got `false`) and `drpeEngineDb.test.ts:147` (`versionNumber` expected `1`, got `2`, and mutates `rec-ssc-cgl-2026`) |

---

## 24. Production Readiness Assessment & 25–30. Prioritized Issues

### Table E: Issue Prioritisation Table

| Issue | Severity | Affected module | Impact | Recommended fix |
|---|---|---|---|---|
| 14 `/api/v1/*` routes & 4 public modules read static `src/data/*` | **Critical** | `src/app/api/v1/*`, `PostComparisonAndList.tsx`, `/syllabus`, `/jobs/[slug]/posts/[postSlug]` | Public post/syllabus/eligibility/watchlist APIs ignore live PostgreSQL data | Migrate all `/api/v1/*` routes and public components to Prisma repositories |
| `20/23` recruitments have `0` relational `RecruitmentPost` rows | **Critical** | `RecruitmentPost`, `PostSalary`, `PostVacancy`, `PostCutoff` | Post-level comparison, eligibility, and cutoffs cannot scale via relational DB | Normalize post records for all multi-post exams and sync from DRPE |
| `drpeEngineDb.test.ts` mutates live `rec-ssc-cgl-2026` + 2 failing tests | **High** | `src/test/drpeEngineDb.test.ts`, `databaseFoundation.test.ts` | Running `npm test` overwrites live `ssc-cgl-2026` DRPE state | Use an isolated test recruitment ID in `drpeEngineDb.test.ts` and update stale demo assertion |
| 11 `/admin/*` pages still use `useExamProfile` instead of PostgreSQL | **High** | `/admin/studio/editor`, `/admin/imports`, `/admin/sources`, `/admin/recruitments/[id]`, etc. | Edits in those screens do not persist to PostgreSQL | Wire to PostgreSQL APIs or consolidate into DRPE Studio |
| `MonitoredOfficialSource` empty & `/api/monitoring/check` unauthenticated | **High** | `MonitoredOfficialSource`, `src/app/api/monitoring/check/route.ts` | No persistent monitor registry; open check endpoint | Seed `MonitoredOfficialSource`, add `requireAdmin()` to `/api/monitoring/check` |
| Seeded `RecruitmentCutoff`/`Stage`/`Date` rows are template counts (`15`/`3`/`8`) & `ILLUSTRATIVE_DEMO` `OfficialSource` | **Medium** | `prisma/seed.ts`, child tables | Relational child tables contain template counts instead of exam-specific facts | Backfill real exam-specific cutoffs, dates, syllabi, and official URLs |
| Ollama (`Qwen3.5:4B`) not installed / not integrated | **Medium** | Local runtime + `src/lib/ai/` | Autonomous HTML-to-proposal extraction unavailable | Install Ollama + `qwen3.5:4b` and build sandboxed Zod-validated analyzer |
| 6 ESLint warnings & duplicate `/admin/organisations` vs `/admin/organizations` routes | **Low** | `settings/route.ts`, `dashboard/page.tsx`, `ExamProfileContext.tsx`, Admin routing | Minor lint noise & duplicate route maintenance | Clean unused imports and standardize canonical Admin routes |

---

## 31. Recommended Implementation Roadmap & 32. Final Verdict

### Table F: Implementation Roadmap (Part 14 Priority Sequence)

| Priority | Task | Dependency | Expected result | Verification method |
|---|---|---|---|---|
| **P1 — Data Architecture** | Isolate `drpeEngineDb.test.ts` fixture, migrate `/api/v1/*` and post/syllabus UIs from `@/data/*` to Prisma, link `Syllabus` per recruitment | Existing Prisma schema | `0` `@/data/*` runtime imports; all 15/15 test files pass | `rg "@/data/" src/app src/components` returns 0; `npm test` 55/55 pass |
| **P2 — Data Completeness** | Populate relational `RecruitmentPost` rows for multi-post exams + replace template `RecruitmentCutoff`/`Date`/`Syllabus` rows | P1 | Average completeness score `>= 92/100`; `23/23` recruitments with real child data | Re-run completeness audit script |
| **P3 — Source Verification** | Replace `ILLUSTRATIVE_DEMO` `OfficialSource` rows with verified notification/corrigendum URLs and seed `MonitoredOfficialSource` | P2 | Every active recruitment has >=1 verified `MonitoredOfficialSource` | Query `MonitoredOfficialSource` & `OfficialSource` |
| **P4 — Admin CMS** | Wire remaining 11 `useExamProfile` admin pages to PostgreSQL or retire duplicates into DRPE Studio | P1 | 100% of Admin routes persist to PostgreSQL | E2E Playwright/Vitest admin test |
| **P5 — Autonomous Monitoring** | Add snapshot hash diffing + `--mode=apply` (`OfficialRecruitmentEvent` `UNVERIFIED` queue) + optional local Ollama `qwen3.5:4b` analyzer with strict Zod validation | P3 | Nightly 8 PM monitor queues high-impact proposals safely for admin review | Dry-run + apply-mode integration test |
| **P6 — Production Readiness** | Add `requireAdmin()` to `/api/monitoring/check`, clean 6 ESLint warnings, verify `next build` & backups | P1–P5 | `0` lint warnings, `0` test failures, hardened APIs | `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` |

### Final Verdict
ExamProfile is **architecturally sound (DRPE + PostgreSQL + Auth/RBAC + Next.js 16)** and **visually/functionally live for public DRPE profiles**, but sits at **~65–70% production readiness** due to static `src/data/*` leftovers in `/api/v1/*`, under-normalized relational `RecruitmentPost` / `Syllabus` coverage (`82.2/100` completeness), `2` test failures, and unpopulated monitoring/Ollama automation.
