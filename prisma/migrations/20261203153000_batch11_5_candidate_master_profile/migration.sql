-- AlterTable
ALTER TABLE "UserEducation" ADD COLUMN     "boardOrUniversity" TEXT,
ADD COLUMN     "cgpa" DOUBLE PRECISION,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "isHighest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "modeOfStudy" TEXT DEFAULT 'REGULAR',
ADD COLUMN     "passingYear" INTEGER,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'COMPLETED',
ADD COLUMN     "stream" TEXT,
ADD COLUMN     "subjects" TEXT[],
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "completionDate" DROP NOT NULL;

-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "alternatePhone" TEXT,
ADD COLUMN     "casteCertificateIssueYear" INTEGER,
ADD COLUMN     "casteCertificateState" TEXT,
ADD COLUMN     "communicationDistrict" TEXT,
ADD COLUMN     "communicationPinCode" TEXT,
ADD COLUMN     "documentReadiness" JSONB,
ADD COLUMN     "domicileCertificateAvailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "domicileIssueYear" INTEGER,
ADD COLUMN     "ewsCertificateValidYear" INTEGER,
ADD COLUMN     "fatherName" TEXT,
ADD COLUMN     "govtEmployeeYears" INTEGER,
ADD COLUMN     "hasCccCertificate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isCentralGovtEmployee" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isEws" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isExServiceman" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isSportsQuota" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isStateGovtEmployee" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isWidowDivorcedWoman" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maritalStatus" TEXT,
ADD COLUMN     "minPayLevel" INTEGER,
ADD COLUMN     "minorityStatus" TEXT,
ADD COLUMN     "mobileNumber" TEXT,
ADD COLUMN     "motherName" TEXT,
ADD COLUMN     "obcNonCreamyLayer" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "permanentDistrict" TEXT,
ADD COLUMN     "permanentPinCode" TEXT,
ADD COLUMN     "permanentState" TEXT,
ADD COLUMN     "preferredDepartments" TEXT[],
ADD COLUMN     "preferredPosts" TEXT[],
ADD COLUMN     "pwbdPercentage" INTEGER,
ADD COLUMN     "pwbdScribeRequired" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pwbdType" TEXT,
ADD COLUMN     "qualifiedExams" TEXT[],
ADD COLUMN     "sectionCompleteness" JSONB,
ADD COLUMN     "shorthandSpeedWpm" INTEGER,
ADD COLUMN     "sportsQuotaLevel" TEXT,
ADD COLUMN     "subCategory" TEXT,
ADD COLUMN     "targetExamYear" INTEGER,
ADD COLUMN     "totalExperienceMonths" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "typingEnglishWpm" INTEGER,
ADD COLUMN     "typingHindiWpm" INTEGER,
ADD COLUMN     "willingToRelocate" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "UserQualification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "issuingBody" TEXT,
    "streamOrTrade" TEXT,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "completionDate" TIMESTAMP(3),
    "scoreOrGrade" TEXT,
    "validityDate" TIMESTAMP(3),
    "typingLanguage" TEXT,
    "typingSpeedWpm" INTEGER,
    "computerProficiency" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserQualification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserWorkExperience" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationName" TEXT NOT NULL,
    "sector" TEXT NOT NULL DEFAULT 'PRIVATE',
    "designation" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "totalMonths" INTEGER NOT NULL DEFAULT 0,
    "payLevelOrGrade" TEXT,
    "isRelevantGovtService" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserWorkExperience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPhysicalProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "heightCm" DOUBLE PRECISION,
    "weightKg" DOUBLE PRECISION,
    "chestUnexpandedCm" DOUBLE PRECISION,
    "chestExpandedCm" DOUBLE PRECISION,
    "visionLeft" TEXT,
    "visionRight" TEXT,
    "colorVisionNormal" BOOLEAN,
    "flatFootOrKnockKneeIssue" BOOLEAN NOT NULL DEFAULT false,
    "medicalFitnessDeclaration" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPhysicalProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserDefenceProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "serviceBranch" TEXT,
    "rankAtDischarge" TEXT,
    "serviceYears" INTEGER,
    "dischargeDate" TIMESTAMP(3),
    "hasNccCertificate" BOOLEAN NOT NULL DEFAULT false,
    "nccCertificateGrade" TEXT,
    "hasNssCertificate" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserDefenceProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserLanguageSkill" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "canRead" BOOLEAN NOT NULL DEFAULT true,
    "canWrite" BOOLEAN NOT NULL DEFAULT true,
    "canSpeak" BOOLEAN NOT NULL DEFAULT true,
    "studiedUpToClass" TEXT,
    "isMotherTongue" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "UserLanguageSkill_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserQualification_userId_idx" ON "UserQualification"("userId");

-- CreateIndex
CREATE INDEX "UserWorkExperience_userId_idx" ON "UserWorkExperience"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPhysicalProfile_userId_key" ON "UserPhysicalProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserDefenceProfile_userId_key" ON "UserDefenceProfile"("userId");

-- CreateIndex
CREATE INDEX "UserLanguageSkill_userId_idx" ON "UserLanguageSkill"("userId");

-- AddForeignKey
ALTER TABLE "UserEducation" ADD CONSTRAINT "UserEducation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserQualification" ADD CONSTRAINT "UserQualification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserWorkExperience" ADD CONSTRAINT "UserWorkExperience_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPhysicalProfile" ADD CONSTRAINT "UserPhysicalProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDefenceProfile" ADD CONSTRAINT "UserDefenceProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLanguageSkill" ADD CONSTRAINT "UserLanguageSkill_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

