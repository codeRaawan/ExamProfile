-- CreateTable
CREATE TABLE "RecruitmentProfileConfiguration" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "schemaVersion" TEXT NOT NULL DEFAULT '1.0.0',
    "draftConfig" JSONB NOT NULL,
    "publishedConfig" JSONB,
    "publishedVersionId" TEXT,
    "workflowStatus" "WorkflowVerificationStatus" NOT NULL DEFAULT 'DRAFT',
    "concurrencyVersion" INTEGER NOT NULL DEFAULT 1,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentProfileConfiguration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentProfileVersion" (
    "id" TEXT NOT NULL,
    "configurationId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "schemaVersion" TEXT NOT NULL,
    "configuration" JSONB NOT NULL,
    "changeSummary" TEXT NOT NULL,
    "publicationStatus" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "verificationStatus" "WorkflowVerificationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdBy" TEXT NOT NULL,
    "publishedBy" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitmentProfileVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DrpeSystemSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "defaultSchemaVersion" TEXT NOT NULL DEFAULT '1.0.0',
    "maxPayloadBytes" INTEGER NOT NULL DEFAULT 524288,
    "maxNestingDepth" INTEGER NOT NULL DEFAULT 4,
    "maxTabs" INTEGER NOT NULL DEFAULT 20,
    "maxSectionsPerTab" INTEGER NOT NULL DEFAULT 30,
    "maxComponentsPerSection" INTEGER NOT NULL DEFAULT 20,
    "maxTableRows" INTEGER NOT NULL DEFAULT 500,
    "allowedComponents" TEXT[],
    "requireVerificationBeforePublish" BOOLEAN NOT NULL DEFAULT false,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DrpeSystemSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentProfileConfiguration_recruitmentId_key" ON "RecruitmentProfileConfiguration"("recruitmentId");

-- CreateIndex
CREATE INDEX "RecruitmentProfileConfiguration_workflowStatus_idx" ON "RecruitmentProfileConfiguration"("workflowStatus");

-- CreateIndex
CREATE INDEX "RecruitmentProfileVersion_recruitmentId_idx" ON "RecruitmentProfileVersion"("recruitmentId");

-- CreateIndex
CREATE INDEX "RecruitmentProfileVersion_publicationStatus_idx" ON "RecruitmentProfileVersion"("publicationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentProfileVersion_recruitmentId_versionNumber_key" ON "RecruitmentProfileVersion"("recruitmentId", "versionNumber");

-- AddForeignKey
ALTER TABLE "RecruitmentProfileConfiguration" ADD CONSTRAINT "RecruitmentProfileConfiguration_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentProfileVersion" ADD CONSTRAINT "RecruitmentProfileVersion_configurationId_fkey" FOREIGN KEY ("configurationId") REFERENCES "RecruitmentProfileConfiguration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
