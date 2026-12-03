-- CreateEnum
CREATE TYPE "BrandingVerificationStatus" AS ENUM ('VERIFIED_OFFICIAL', 'PENDING_VERIFICATION', 'SOURCE_UNAVAILABLE', 'REJECTED');

-- CreateEnum
CREATE TYPE "BrandingLogoType" AS ENUM ('ORGANISATION_LOGO', 'EXAMINATION_LOGO', 'OFFICIAL_EMBLEM', 'PLACEHOLDER');

-- CreateTable
CREATE TABLE "BrandingAsset" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "examinationId" TEXT,
    "logoType" "BrandingLogoType" NOT NULL DEFAULT 'ORGANISATION_LOGO',
    "assetPath" TEXT,
    "sourceUrl" TEXT,
    "verificationStatus" "BrandingVerificationStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "lastVerifiedAt" TIMESTAMP(3),
    "altText" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "mimeType" TEXT,
    "attribution" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandingAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BrandingAsset_organizationId_key" ON "BrandingAsset"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandingAsset_examinationId_key" ON "BrandingAsset"("examinationId");

-- CreateIndex
CREATE INDEX "BrandingAsset_verificationStatus_isActive_idx" ON "BrandingAsset"("verificationStatus", "isActive");

-- AddForeignKey
ALTER TABLE "BrandingAsset" ADD CONSTRAINT "BrandingAsset_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandingAsset" ADD CONSTRAINT "BrandingAsset_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "Examination"("id") ON DELETE CASCADE ON UPDATE CASCADE;

