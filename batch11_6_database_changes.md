# ExamProfile — Batch 11.6 Database Changes

## 1. Backup & Migration
- **Pre-migration PostgreSQL backup:** `examprofile_pre_batch11_6.sql` (`1,513,527` bytes).
- **Additive Migration:** `prisma/migrations/20261203155100_batch11_6_branding_registry/migration.sql`.
- **Data Preservation:** All existing `Organization`, `Examination`, `Recruitment`, and `User` records preserved without resets.

## 2. Schema Additions (`prisma/schema.prisma`)
- **Enums:** `BrandingVerificationStatus` (`VERIFIED_OFFICIAL`, `PENDING_VERIFICATION`, `SOURCE_UNAVAILABLE`, `REJECTED`), `BrandingLogoType` (`ORGANISATION_LOGO`, `EXAMINATION_LOGO`, `OFFICIAL_EMBLEM`, `PLACEHOLDER`).
- **Model `BrandingAsset`:** Unique `organizationId` and `examinationId` optional foreign keys (`onDelete: Cascade`), `logoType`, `assetPath`, `sourceUrl`, `verificationStatus`, `lastVerifiedAt`, `altText`, `width`, `height`, `mimeType`, `attribution`, `isActive`, `updatedBy`.
- **Seeded Records:** 11 `BrandingAsset` rows seeded via `prisma/seed-branding.ts` with `Organization.logoUrl` synced.
