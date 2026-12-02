# Examination Data Model

The Prisma `Examination` model stores:
- **Identity & Parent:** `id`, `slug` (`@unique` globally to preserve `/jobs/[slug]` and `/api/examinations/[slug]` URL stability), `name`, `shortName`, `category`, `organizationId` (`onDelete: Restrict`)
- **Official Portals:** `conductingAuthority`, `examUrl`, `notificationPortalUrl`, `syllabusUrl`, `resultPortalUrl`
- **Metadata & Templates:** `examType`, `examMode`, `languageAvailability`, `defaultQualification`, `defaultSelectionTemplate`, `defaultSyllabusRef`, `frequency`
- **Lifecycle & Verification:** `isActive`, `isArchived`, `archivedAt`, `verificationStatus`, `sourceMetadata`, `verificationNotes`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt`
