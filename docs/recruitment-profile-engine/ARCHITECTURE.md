# Dynamic Recruitment Profile Engine (DRPE) — Architecture

## Core Separation
DRPE separates **Layer A (Recruitment Data)** stored in normalized PostgreSQL models (`Recruitment`, `RecruitmentPost`, `RecruitmentNotification`, `PostCutoff`) from **Layer B (Profile Layout Configuration)** stored as versioned JSONB in `RecruitmentProfileConfiguration` and `RecruitmentProfileVersion`.

## Key Modules
- **Schemas & Validation:** `src/features/recruitment-profile/schemas/{drpeSchema,drpeValidator}.ts`
- **Import & Legacy Adapter:** `src/features/recruitment-profile/lib/{importEngine,legacyAdapter}.ts`
- **Component Registry & Renderer:** `src/features/recruitment-profile/components/{registry,DynamicProfileRenderer,DrpeProfileBuilder,DrpeOverviewWidget}.tsx`
- **Database & APIs:** `src/lib/db/repositories/drpeProfiles.ts`, `/api/admin/drpe/*`, `/api/drpe/profiles/[slug]`
