-- CreateEnum
CREATE TYPE "SourceClassification" AS ENUM ('OFFICIAL_RECRUITMENT_PORTAL', 'OFFICIAL_NOTIFICATION', 'OFFICIAL_CORRIGENDUM', 'OFFICIAL_RESULT', 'OFFICIAL_ADMIT_CARD', 'OFFICIAL_CUTOFF_NOTICE', 'OFFICIAL_SYLLABUS', 'OFFICIAL_DEPARTMENT_PAGE', 'GOVERNMENT_SOURCE', 'SUPPLEMENTARY_SOURCE');

-- CreateEnum
CREATE TYPE "FreshnessStatus" AS ENUM ('CURRENT', 'REVIEW_DUE', 'STALE', 'UNAVAILABLE', 'NOT_CHECKED', 'PENDING_RESEARCH');

-- CreateEnum
CREATE TYPE "ProvenanceVerificationStatus" AS ENUM ('DRAFT', 'PENDING_VERIFICATION', 'VERIFIED', 'PUBLISHED', 'CORRECTION_REQUIRED', 'CONFLICTING', 'OUTDATED', 'ARCHIVED', 'PENDING_RESEARCH');

-- AlterTable
ALTER TABLE "OfficialSource" ADD COLUMN     "accessDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "classification" "SourceClassification" NOT NULL DEFAULT 'OFFICIAL_RECRUITMENT_PORTAL',
ADD COLUMN     "examinationId" TEXT,
ADD COLUMN     "freshnessStatus" "FreshnessStatus" NOT NULL DEFAULT 'CURRENT',
ADD COLUMN     "isArchived" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastCheckedAt" TIMESTAMP(3),
ADD COLUMN     "lastSuccessfulCheckAt" TIMESTAMP(3),
ADD COLUMN     "nextReviewDate" TIMESTAMP(3),
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "organizationId" TEXT,
ADD COLUMN     "postId" TEXT,
ADD COLUMN     "sourceOrganization" TEXT,
ADD COLUMN     "trustLevel" TEXT NOT NULL DEFAULT 'OFFICIAL_PRIMARY';

-- CreateTable
CREATE TABLE "FieldProvenance" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "recruitmentId" TEXT,
    "postId" TEXT,
    "fieldIdentifier" TEXT NOT NULL,
    "informationCategory" TEXT NOT NULL DEFAULT 'GENERAL',
    "currentValue" TEXT NOT NULL,
    "supersededValue" TEXT,
    "sourceId" TEXT NOT NULL,
    "evidenceText" TEXT,
    "clauseReference" TEXT,
    "effectiveDate" TIMESTAMP(3),
    "corrigendumRef" TEXT,
    "reasonForChange" TEXT,
    "verificationStatus" "ProvenanceVerificationStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "freshnessStatus" "FreshnessStatus" NOT NULL DEFAULT 'CURRENT',
    "isConflict" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "lastCheckedAt" TIMESTAMP(3),
    "nextReviewDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FieldProvenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FieldProvenanceHistory" (
    "id" TEXT NOT NULL,
    "provenanceId" TEXT NOT NULL,
    "previousValue" TEXT,
    "newValue" TEXT NOT NULL,
    "sourceId" TEXT,
    "corrigendumRef" TEXT,
    "reasonForChange" TEXT NOT NULL,
    "effectiveDate" TIMESTAMP(3),
    "detectionDate" TIMESTAMP(3),
    "verificationDate" TIMESTAMP(3),
    "changedBy" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FieldProvenanceHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchBacklogItem" (
    "id" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "postId" TEXT,
    "informationCategory" TEXT NOT NULL,
    "missingField" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "officialSourceUrl" TEXT,
    "status" "ProvenanceVerificationStatus" NOT NULL DEFAULT 'PENDING_RESEARCH',
    "lastResearchDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolutionNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchBacklogItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FieldProvenance_entityType_entityId_fieldIdentifier_idx" ON "FieldProvenance"("entityType", "entityId", "fieldIdentifier");

-- CreateIndex
CREATE INDEX "FieldProvenance_recruitmentId_idx" ON "FieldProvenance"("recruitmentId");

-- CreateIndex
CREATE INDEX "FieldProvenance_postId_idx" ON "FieldProvenance"("postId");

-- CreateIndex
CREATE INDEX "FieldProvenance_sourceId_idx" ON "FieldProvenance"("sourceId");

-- CreateIndex
CREATE INDEX "FieldProvenance_verificationStatus_idx" ON "FieldProvenance"("verificationStatus");

-- CreateIndex
CREATE INDEX "FieldProvenance_freshnessStatus_idx" ON "FieldProvenance"("freshnessStatus");

-- CreateIndex
CREATE INDEX "FieldProvenance_isConflict_idx" ON "FieldProvenance"("isConflict");

-- CreateIndex
CREATE UNIQUE INDEX "FieldProvenance_entityType_entityId_fieldIdentifier_sourceI_key" ON "FieldProvenance"("entityType", "entityId", "fieldIdentifier", "sourceId");

-- CreateIndex
CREATE INDEX "FieldProvenanceHistory_provenanceId_idx" ON "FieldProvenanceHistory"("provenanceId");

-- CreateIndex
CREATE INDEX "FieldProvenanceHistory_changedAt_idx" ON "FieldProvenanceHistory"("changedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchBacklogItem_dedupeKey_key" ON "ResearchBacklogItem"("dedupeKey");

-- CreateIndex
CREATE INDEX "ResearchBacklogItem_recruitmentId_idx" ON "ResearchBacklogItem"("recruitmentId");

-- CreateIndex
CREATE INDEX "ResearchBacklogItem_postId_idx" ON "ResearchBacklogItem"("postId");

-- CreateIndex
CREATE INDEX "ResearchBacklogItem_status_idx" ON "ResearchBacklogItem"("status");

-- CreateIndex
CREATE INDEX "OfficialSource_recruitmentId_idx" ON "OfficialSource"("recruitmentId");

-- CreateIndex
CREATE INDEX "OfficialSource_organizationId_idx" ON "OfficialSource"("organizationId");

-- CreateIndex
CREATE INDEX "OfficialSource_examinationId_idx" ON "OfficialSource"("examinationId");

-- CreateIndex
CREATE INDEX "OfficialSource_postId_idx" ON "OfficialSource"("postId");

-- CreateIndex
CREATE INDEX "OfficialSource_classification_idx" ON "OfficialSource"("classification");

-- CreateIndex
CREATE INDEX "OfficialSource_freshnessStatus_idx" ON "OfficialSource"("freshnessStatus");

-- CreateIndex
CREATE INDEX "OfficialSource_status_idx" ON "OfficialSource"("status");

-- AddForeignKey
ALTER TABLE "FieldProvenance" ADD CONSTRAINT "FieldProvenance_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "OfficialSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FieldProvenanceHistory" ADD CONSTRAINT "FieldProvenanceHistory_provenanceId_fkey" FOREIGN KEY ("provenanceId") REFERENCES "FieldProvenance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FieldProvenanceHistory" ADD CONSTRAINT "FieldProvenanceHistory_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "OfficialSource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

