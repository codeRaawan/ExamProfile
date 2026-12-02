-- AlterTable
ALTER TABLE "Examination" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "defaultQualification" TEXT,
ADD COLUMN     "defaultSelectionTemplate" TEXT,
ADD COLUMN     "defaultSyllabusRef" TEXT,
ADD COLUMN     "examMode" TEXT,
ADD COLUMN     "examType" TEXT,
ADD COLUMN     "isArchived" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "notificationPortalUrl" TEXT,
ADD COLUMN     "resultPortalUrl" TEXT,
ADD COLUMN     "sourceMetadata" TEXT,
ADD COLUMN     "syllabusUrl" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ADD COLUMN     "verificationNotes" TEXT;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "city" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "isArchived" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "officialSourceUrl" TEXT,
ADD COLUMN     "sourceTitle" TEXT,
ADD COLUMN     "updatedBy" TEXT,
ADD COLUMN     "verificationNotes" TEXT;

-- CreateIndex
CREATE INDEX "Examination_isArchived_idx" ON "Examination"("isArchived");

-- CreateIndex
CREATE INDEX "Organization_isArchived_idx" ON "Organization"("isArchived");
