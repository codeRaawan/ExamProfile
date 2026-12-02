# Organisation Data Model

The existing Prisma model `Organization` (preserved without duplicating tables) stores:
- **Identity & Classification:** `id`, `slug` (`@unique`), `name`, `shortName`, `type`, `description`, `logoUrl`
- **Websites & Location:** `website`, `portalUrl`, `headquarters`, `state`, `city`, `contactInfo`
- **Lifecycle & Audit:** `isActive`, `isArchived`, `archivedAt`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt`
- **Verification:** `verificationStatus`, `officialSourceUrl`, `sourceTitle`, `lastVerifiedAt`, `verificationNotes`, `sourceMetadata`
- **Indexes:** `isActive`, `isArchived`, `type`
