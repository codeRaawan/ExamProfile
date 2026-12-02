# ExamProfile — Architecture Decision Records (ADRs)

## ADR-001: Organisation → Examination → Recruitment Cycle → Post Hierarchy
- **Decision:** Model `Organization`, `Examination`, `Recruitment` (Cycle), and `RecruitmentPost` as distinct normalized entities.
- **Reasoning:** An examination (e.g., SSC CGL) spans multiple annual cycles (2025, 2026, 2027), and each cycle contains multiple posts with independent age limits, pay levels, vacancies, and cutoffs.
- **Alternative Considered:** Storing cycle data on `Examination` or flattening posts into JSON blobs. Rejected because it overwrites historical years and breaks post-level eligibility/cutoff queries.

## ADR-002: PostgreSQL as Source of Truth, JSON as CMS Import/Export Format
- **Decision:** Keep PostgreSQL (via Prisma) as the relational source of truth and use strict Zod-validated JSON (`src/lib/cms/schema.ts`) only as the authoring/import/export transport.
- **Reasoning:** Enables relational foreign keys, indexing, and SQL integrity while giving admins fast bulk/template authoring.

## ADR-003: Schema Versioning & Explicit Migrations (`1.0 → 1.1 → 2.0`)
- **Decision:** Require `schema_version` on every CMS document and run explicit `migrateCmsDocumentToLatest()` conversions.
- **Reasoning:** Prevents silent reinterpretation of legacy templates when new fields (e.g., `syllabus`, `workflow_state`) are introduced.

## ADR-004: Stable Natural Keys for Partial Updates
- **Decision:** Reconcile `PARTIAL_UPDATE` and `REPLACE_SELECTED_SECTION` imports using `post_slug`, `stage_id`, `date_id`, and `cutoff_id` rather than array index.
- **Reasoning:** Merging by array position corrupts records if a post is inserted or reordered.

## ADR-005: Three-Level Deterministic Eligibility AST
- **Decision:** Represent eligibility rules as a recursive `RuleConditionNode` AST (`AND`, `OR`, `AGE_RANGE`, `EDUCATION_AT_LEAST`, `DATE_BEFORE_OR_ON`, `NUMERIC_MIN`, `EQUALS`, `CONDITIONAL_CLARIFICATION`) evaluated independently across `EXAMINATION`, `RECRUITMENT`, and `POST`.
- **Reasoning:** Guarantees explainable, deterministic, auditable results without AI guessing, and prevents exam-level eligibility from implying universal post-level eligibility.

## ADR-006: Method A Official Monitoring & Student Confirmation Separation
- **Decision:** Monitor only official public URLs/RSS/APIs and keep `officialEventStatus` strictly separate from student-reported `UserApplication.status`, updating personal status only upon explicit `StudentConfirmationResponse`.
- **Reasoning:** Public notices never establish individual candidate outcomes (e.g., whether a specific student downloaded an admit card or qualified).
