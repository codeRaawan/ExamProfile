-- CreateEnum
CREATE TYPE "RecruitmentCategory" AS ENUM ('SSC', 'UPSC', 'RAILWAY', 'BANKING', 'BPSC', 'BIHAR_STATE', 'OTHER_STATE_PSC', 'DEFENCE', 'TEACHING', 'PSU');

-- CreateEnum
CREATE TYPE "RecruitmentStatus" AS ENUM ('UPCOMING', 'ACTIVE', 'CLOSED', 'RESULT_ANNOUNCED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('VERIFIED', 'UNVERIFIED', 'ILLUSTRATIVE_DEMO');

-- CreateEnum
CREATE TYPE "SocialCategory" AS ENUM ('UR', 'OBC', 'EWS', 'SC', 'ST');

-- CreateEnum
CREATE TYPE "EducationLevel" AS ENUM ('TENTH', 'TWELFTH', 'DIPLOMA', 'GRADUATE', 'POST_GRADUATE', 'PHD');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('INTERESTED', 'NOT_APPLIED', 'APPLIED', 'ADMIT_CARD_RELEASED', 'EXAMINATION_SCHEDULED', 'APPEARED', 'RESULT_AWAITED', 'SELECTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('ORIGINAL', 'CORRIGENDUM', 'VACANCY_REVISION', 'EXTENSION', 'EXAM_SCHEDULE', 'ADMIT_CARD', 'ANSWER_KEY', 'RESULT', 'OTHER');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ImportType" AS ENUM ('COMPLETE_PROFILE', 'NOTIFICATION', 'VACANCIES', 'POSTS', 'SALARY', 'ELIGIBILITY', 'CUTOFFS', 'SYLLABUS', 'IMPORTANT_DATES', 'OFFICIAL_SOURCES');

-- CreateEnum
CREATE TYPE "ImportOperationType" AS ENUM ('CREATE', 'UPDATE', 'PARTIAL_UPDATE', 'REPLACE_SECTION', 'CLONE_AND_IMPORT');

-- CreateEnum
CREATE TYPE "ImportJobStatus" AS ENUM ('PENDING', 'VALIDATING', 'VALIDATED', 'IMPORTING', 'COMPLETED', 'FAILED', 'ROLLED_BACK');

-- CreateEnum
CREATE TYPE "ImportFileValidationStatus" AS ENUM ('PENDING', 'VALID', 'WARNING', 'INVALID');

-- CreateEnum
CREATE TYPE "ImportFilePersistenceStatus" AS ENUM ('PENDING', 'PERSISTED', 'SKIPPED_DUPLICATE', 'FAILED', 'ROLLED_BACK');

-- CreateEnum
CREATE TYPE "WorkflowVerificationStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'VERIFIED', 'PUBLISHED', 'CORRECTION_REQUIRED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "portalUrl" TEXT,
    "headquarters" TEXT,
    "contactInfo" TEXT,
    "logoUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',
    "sourceMetadata" TEXT,
    "state" TEXT,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Examination" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "category" "RecruitmentCategory" NOT NULL,
    "organizationId" TEXT NOT NULL,
    "conductingAuthority" TEXT,
    "examUrl" TEXT,
    "languageAvailability" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',
    "description" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Examination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recruitment" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "advtNumber" TEXT NOT NULL,
    "examinationId" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "status" "RecruitmentStatus" NOT NULL,
    "totalVacancies" INTEGER NOT NULL,
    "payLevel" TEXT NOT NULL,
    "basicPay" INTEGER NOT NULL,
    "estimatedGross" INTEGER NOT NULL,
    "estimatedInHand" INTEGER NOT NULL,
    "applicationFeeGen" INTEGER NOT NULL,
    "applicationFeeRes" INTEGER NOT NULL,
    "notificationDate" TIMESTAMP(3) NOT NULL,
    "applicationStart" TIMESTAMP(3) NOT NULL,
    "applicationEnd" TIMESTAMP(3) NOT NULL,
    "examDateText" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "isDemoData" BOOLEAN NOT NULL DEFAULT true,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recruitment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentNotification" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "notificationNumber" TEXT NOT NULL,
    "notificationType" "NotificationType" NOT NULL DEFAULT 'ORIGINAL',
    "publicationDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "officialSourceUrl" TEXT NOT NULL,
    "documentUrl" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',
    "publicationStatus" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentVacancy" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "postName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "payLevel" TEXT NOT NULL,
    "ur" INTEGER NOT NULL,
    "obc" INTEGER NOT NULL,
    "sc" INTEGER NOT NULL,
    "st" INTEGER NOT NULL,
    "ews" INTEGER NOT NULL,
    "pwbd" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,

    CONSTRAINT "RecruitmentVacancy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EligibilityRule" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "postName" TEXT,
    "minAge" INTEGER NOT NULL,
    "maxAge" INTEGER NOT NULL,
    "ageReferenceDate" TIMESTAMP(3) NOT NULL,
    "relaxationObc" INTEGER NOT NULL DEFAULT 3,
    "relaxationScSt" INTEGER NOT NULL DEFAULT 5,
    "relaxationPwbd" INTEGER NOT NULL DEFAULT 10,
    "requiredEducation" "EducationLevel" NOT NULL,
    "qualificationDeadline" TIMESTAMP(3) NOT NULL,
    "nationalityRequired" TEXT NOT NULL DEFAULT 'Indian',
    "domicileState" TEXT,
    "genderRequired" TEXT,
    "physicalStandards" TEXT,
    "customConditions" TEXT[],
    "sourceReference" TEXT NOT NULL,

    CONSTRAINT "EligibilityRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentStage" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "totalMarks" INTEGER NOT NULL,
    "negativeMark" TEXT,
    "description" TEXT NOT NULL,

    CONSTRAINT "RecruitmentStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentDate" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isTentative" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RecruitmentDate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentCutoff" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "stage" TEXT NOT NULL,
    "postName" TEXT,
    "category" "SocialCategory" NOT NULL,
    "marks" DOUBLE PRECISION NOT NULL,
    "maxMarks" DOUBLE PRECISION NOT NULL,
    "isDemoData" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "RecruitmentCutoff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfficialSource" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicationDate" TIMESTAMP(3) NOT NULL,
    "lastVerifiedDate" TIMESTAMP(3) NOT NULL,
    "status" "VerificationStatus" NOT NULL,

    CONSTRAINT "OfficialSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3),
    "category" "SocialCategory" NOT NULL DEFAULT 'UR',
    "gender" TEXT,
    "domicileState" TEXT,
    "nationality" TEXT NOT NULL DEFAULT 'Indian',
    "highestQualification" "EducationLevel" NOT NULL DEFAULT 'GRADUATE',
    "qualificationCompletionDate" TIMESTAMP(3),
    "additionalQualifications" TEXT[],
    "preferredExams" TEXT[],
    "preferredStates" TEXT[],
    "isPwbd" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserApplication" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'INTERESTED',
    "officialEventStatus" TEXT,
    "lastConfirmationAt" TIMESTAMP(3),
    "pendingConfirmationEventId" TEXT,
    "applicationNumber" TEXT,
    "registrationNumber" TEXT,
    "applicationDate" TIMESTAMP(3),
    "feePaid" INTEGER,
    "notes" TEXT,
    "attachedDocIds" TEXT[],
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserDocumentMetadata" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSizeKb" INTEGER NOT NULL,
    "expiryDate" TIMESTAMP(3),
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserDocumentMetadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bookmark" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bookmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonitoredOfficialSource" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sourceKind" TEXT NOT NULL,
    "frequency" TEXT NOT NULL DEFAULT '1h',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "lastCheckedAt" TIMESTAMP(3),
    "lastCheckStatus" TEXT NOT NULL DEFAULT 'NEVER_CHECKED',
    "lastHttpStatus" INTEGER,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MonitoredOfficialSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfficialRecruitmentEvent" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "officialSourceUrl" TEXT NOT NULL,
    "sourceOrganization" TEXT NOT NULL,
    "detectionTimestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publicationTimestamp" TIMESTAMP(3),
    "eventType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "eventFingerprint" TEXT NOT NULL,

    CONSTRAINT "OfficialRecruitmentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceCheckLog" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,
    "httpStatus" INTEGER,
    "detectedEventsCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,

    CONSTRAINT "SourceCheckLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentConfirmationResponse" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "response" TEXT NOT NULL,
    "mappedApplicationStatus" TEXT,
    "responseTimestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentConfirmationResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentPost" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "postName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "ministry" TEXT NOT NULL,
    "postingLocations" TEXT NOT NULL,
    "responsibilities" TEXT NOT NULL,
    "promotionHierarchy" TEXT[],

    CONSTRAINT "RecruitmentPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostSalary" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "payLevel" TEXT NOT NULL,
    "basicPay" INTEGER NOT NULL,
    "allowances" TEXT NOT NULL,
    "deductions" TEXT NOT NULL,
    "grossSalaryEstimate" INTEGER NOT NULL,
    "inHandSalaryEstimate" INTEGER NOT NULL,
    "isEstimate" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',

    CONSTRAINT "PostSalary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostVacancy" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "ur" INTEGER,
    "obc" INTEGER,
    "ews" INTEGER,
    "sc" INTEGER,
    "st" INTEGER,
    "pwbd" INTEGER,
    "total" INTEGER,
    "source" TEXT NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',

    CONSTRAINT "PostVacancy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostEligibilityRule" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "minAge" INTEGER NOT NULL,
    "maxAge" INTEGER NOT NULL,
    "ageReferenceDate" TIMESTAMP(3) NOT NULL,
    "qualification" TEXT NOT NULL,
    "requiredEducation" "EducationLevel" NOT NULL,
    "physicalStandards" TEXT,
    "postSpecificNotes" TEXT[],
    "source" TEXT NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',

    CONSTRAINT "PostEligibilityRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostCutoff" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "postId" TEXT,
    "year" INTEGER NOT NULL,
    "stage" TEXT NOT NULL,
    "classification" TEXT NOT NULL,
    "category" "SocialCategory" NOT NULL,
    "cutoffValue" DOUBLE PRECISION,
    "maxMarks" DOUBLE PRECISION NOT NULL,
    "methodology" TEXT NOT NULL,
    "officialSource" TEXT NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',

    CONSTRAINT "PostCutoff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserWatchlist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserWatchlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserReminder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "reminderDate" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserReminder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPostPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "rankedPostIds" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "confirmedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPostPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackingTimeline" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackingTimeline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EligibilityRuleGroup" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "postId" TEXT,
    "operator" TEXT NOT NULL,
    "rulesJson" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EligibilityRuleGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EligibilityException" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "postId" TEXT,
    "category" "SocialCategory" NOT NULL,
    "conditionText" TEXT NOT NULL,
    "relaxationYrs" INTEGER NOT NULL DEFAULT 0,
    "clause" TEXT NOT NULL,

    CONSTRAINT "EligibilityException_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationVersion" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "normalizedText" TEXT NOT NULL,
    "diffSummary" TEXT,
    "requiresManualReview" BOOLEAN NOT NULL DEFAULT false,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STUDENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserEducation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "level" "EducationLevel" NOT NULL,
    "degreeName" TEXT NOT NULL,
    "institution" TEXT NOT NULL,
    "completionDate" TIMESTAMP(3) NOT NULL,
    "percentage" DOUBLE PRECISION,

    CONSTRAINT "UserEducation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Syllabus" (
    "id" TEXT NOT NULL,
    "examinationId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Syllabus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyllabusSubject" (
    "id" TEXT NOT NULL,
    "syllabusId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "SyllabusSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyllabusTopic" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "subtopics" TEXT[],

    CONSTRAINT "SyllabusTopic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreviousYearPaper" (
    "id" TEXT NOT NULL,
    "examinationId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "stage" TEXT NOT NULL,
    "shift" TEXT,
    "language" TEXT NOT NULL DEFAULT 'English / Hindi',
    "paperUrl" TEXT NOT NULL,
    "answerKeyUrl" TEXT,
    "topicTags" TEXT[],
    "difficulty" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',

    CONSTRAINT "PreviousYearPaper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminRole" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roleName" TEXT NOT NULL,
    "permissions" TEXT[],
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamCentre" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "centreName" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "reportingTime" TEXT NOT NULL,
    "travelNotes" TEXT,
    "instructions" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamCentre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeePaymentRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "referenceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeePaymentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportJob" (
    "id" TEXT NOT NULL,
    "importType" "ImportType" NOT NULL,
    "operationType" "ImportOperationType" NOT NULL,
    "organizationId" TEXT,
    "examinationId" TEXT,
    "recruitmentId" TEXT,
    "initiatedBy" TEXT NOT NULL,
    "status" "ImportJobStatus" NOT NULL DEFAULT 'PENDING',
    "schemaVersion" TEXT NOT NULL,
    "totalFiles" INTEGER NOT NULL DEFAULT 0,
    "createdCount" INTEGER NOT NULL DEFAULT 0,
    "updatedCount" INTEGER NOT NULL DEFAULT 0,
    "unchangedCount" INTEGER NOT NULL DEFAULT 0,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "invalidCount" INTEGER NOT NULL DEFAULT 0,
    "warningCount" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "errorSummary" TEXT,

    CONSTRAINT "ImportJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportFile" (
    "id" TEXT NOT NULL,
    "importJobId" TEXT NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "fileFormat" TEXT NOT NULL,
    "fileChecksum" TEXT NOT NULL,
    "targetSection" TEXT NOT NULL,
    "targetRecruitmentId" TEXT,
    "schemaVersion" TEXT NOT NULL,
    "validationStatus" "ImportFileValidationStatus" NOT NULL DEFAULT 'PENDING',
    "persistenceStatus" "ImportFilePersistenceStatus" NOT NULL DEFAULT 'PENDING',
    "errorDetails" JSONB,
    "warningDetails" JSONB,
    "storagePath" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationRecord" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "verificationStatus" "WorkflowVerificationStatus" NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "sourceTitle" TEXT NOT NULL,
    "clauseReference" TEXT,
    "publicationDate" TIMESTAMP(3),
    "verifiedBy" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "previousStatus" "WorkflowVerificationStatus",
    "currentStatus" "WorkflowVerificationStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE INDEX "Organization_isActive_idx" ON "Organization"("isActive");

-- CreateIndex
CREATE INDEX "Organization_type_idx" ON "Organization"("type");

-- CreateIndex
CREATE UNIQUE INDEX "Examination_slug_key" ON "Examination"("slug");

-- CreateIndex
CREATE INDEX "Examination_organizationId_idx" ON "Examination"("organizationId");

-- CreateIndex
CREATE INDEX "Examination_category_idx" ON "Examination"("category");

-- CreateIndex
CREATE INDEX "Examination_isActive_idx" ON "Examination"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Recruitment_slug_key" ON "Recruitment"("slug");

-- CreateIndex
CREATE INDEX "Recruitment_examinationId_idx" ON "Recruitment"("examinationId");

-- CreateIndex
CREATE INDEX "Recruitment_status_idx" ON "Recruitment"("status");

-- CreateIndex
CREATE INDEX "Recruitment_year_idx" ON "Recruitment"("year");

-- CreateIndex
CREATE INDEX "RecruitmentNotification_recruitmentId_idx" ON "RecruitmentNotification"("recruitmentId");

-- CreateIndex
CREATE INDEX "RecruitmentNotification_publicationDate_idx" ON "RecruitmentNotification"("publicationDate");

-- CreateIndex
CREATE INDEX "RecruitmentNotification_notificationType_idx" ON "RecruitmentNotification"("notificationType");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentNotification_recruitmentId_notificationNumber_key" ON "RecruitmentNotification"("recruitmentId", "notificationNumber");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_email_key" ON "UserProfile"("email");

-- CreateIndex
CREATE INDEX "UserApplication_userId_recruitmentId_idx" ON "UserApplication"("userId", "recruitmentId");

-- CreateIndex
CREATE INDEX "UserApplication_status_idx" ON "UserApplication"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Bookmark_userId_recruitmentId_key" ON "Bookmark"("userId", "recruitmentId");

-- CreateIndex
CREATE UNIQUE INDEX "OfficialRecruitmentEvent_eventFingerprint_key" ON "OfficialRecruitmentEvent"("eventFingerprint");

-- CreateIndex
CREATE INDEX "StudentConfirmationResponse_userId_recruitmentId_idx" ON "StudentConfirmationResponse"("userId", "recruitmentId");

-- CreateIndex
CREATE INDEX "RecruitmentPost_recruitmentId_idx" ON "RecruitmentPost"("recruitmentId");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentPost_recruitmentId_slug_key" ON "RecruitmentPost"("recruitmentId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "PostSalary_postId_key" ON "PostSalary"("postId");

-- CreateIndex
CREATE UNIQUE INDEX "PostVacancy_postId_key" ON "PostVacancy"("postId");

-- CreateIndex
CREATE UNIQUE INDEX "PostEligibilityRule_postId_key" ON "PostEligibilityRule"("postId");

-- CreateIndex
CREATE INDEX "PostCutoff_recruitmentId_postId_year_idx" ON "PostCutoff"("recruitmentId", "postId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "UserWatchlist_userId_recruitmentId_key" ON "UserWatchlist"("userId", "recruitmentId");

-- CreateIndex
CREATE INDEX "UserReminder_userId_reminderDate_idx" ON "UserReminder"("userId", "reminderDate");

-- CreateIndex
CREATE UNIQUE INDEX "UserPostPreference_userId_recruitmentId_key" ON "UserPostPreference"("userId", "recruitmentId");

-- CreateIndex
CREATE INDEX "TrackingTimeline_applicationId_idx" ON "TrackingTimeline"("applicationId");

-- CreateIndex
CREATE INDEX "EligibilityRuleGroup_recruitmentId_postId_idx" ON "EligibilityRuleGroup"("recruitmentId", "postId");

-- CreateIndex
CREATE INDEX "NotificationVersion_recruitmentId_version_idx" ON "NotificationVersion"("recruitmentId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "UserEducation_userId_idx" ON "UserEducation"("userId");

-- CreateIndex
CREATE INDEX "Syllabus_examinationId_idx" ON "Syllabus"("examinationId");

-- CreateIndex
CREATE INDEX "PreviousYearPaper_examinationId_year_idx" ON "PreviousYearPaper"("examinationId", "year");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "AdminRole_userId_key" ON "AdminRole"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamCentre_userId_recruitmentId_key" ON "ExamCentre"("userId", "recruitmentId");

-- CreateIndex
CREATE INDEX "FeePaymentRecord_userId_idx" ON "FeePaymentRecord"("userId");

-- CreateIndex
CREATE INDEX "ImportJob_status_idx" ON "ImportJob"("status");

-- CreateIndex
CREATE INDEX "ImportJob_recruitmentId_idx" ON "ImportJob"("recruitmentId");

-- CreateIndex
CREATE INDEX "ImportJob_initiatedBy_idx" ON "ImportJob"("initiatedBy");

-- CreateIndex
CREATE INDEX "ImportJob_startedAt_idx" ON "ImportJob"("startedAt");

-- CreateIndex
CREATE INDEX "ImportFile_importJobId_idx" ON "ImportFile"("importJobId");

-- CreateIndex
CREATE INDEX "ImportFile_fileChecksum_idx" ON "ImportFile"("fileChecksum");

-- CreateIndex
CREATE UNIQUE INDEX "ImportFile_importJobId_fileChecksum_key" ON "ImportFile"("importJobId", "fileChecksum");

-- CreateIndex
CREATE INDEX "VerificationRecord_entityType_entityId_idx" ON "VerificationRecord"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "VerificationRecord_verificationStatus_idx" ON "VerificationRecord"("verificationStatus");

-- CreateIndex
CREATE INDEX "VerificationRecord_verifiedAt_idx" ON "VerificationRecord"("verifiedAt");

-- AddForeignKey
ALTER TABLE "Examination" ADD CONSTRAINT "Examination_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recruitment" ADD CONSTRAINT "Recruitment_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "Examination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentNotification" ADD CONSTRAINT "RecruitmentNotification_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentVacancy" ADD CONSTRAINT "RecruitmentVacancy_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EligibilityRule" ADD CONSTRAINT "EligibilityRule_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentStage" ADD CONSTRAINT "RecruitmentStage_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentDate" ADD CONSTRAINT "RecruitmentDate_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentCutoff" ADD CONSTRAINT "RecruitmentCutoff_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfficialSource" ADD CONSTRAINT "OfficialSource_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserApplication" ADD CONSTRAINT "UserApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserApplication" ADD CONSTRAINT "UserApplication_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDocumentMetadata" ADD CONSTRAINT "UserDocumentMetadata_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserNotification" ADD CONSTRAINT "UserNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentPost" ADD CONSTRAINT "RecruitmentPost_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostSalary" ADD CONSTRAINT "PostSalary_postId_fkey" FOREIGN KEY ("postId") REFERENCES "RecruitmentPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostVacancy" ADD CONSTRAINT "PostVacancy_postId_fkey" FOREIGN KEY ("postId") REFERENCES "RecruitmentPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostEligibilityRule" ADD CONSTRAINT "PostEligibilityRule_postId_fkey" FOREIGN KEY ("postId") REFERENCES "RecruitmentPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostCutoff" ADD CONSTRAINT "PostCutoff_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostCutoff" ADD CONSTRAINT "PostCutoff_postId_fkey" FOREIGN KEY ("postId") REFERENCES "RecruitmentPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyllabusSubject" ADD CONSTRAINT "SyllabusSubject_syllabusId_fkey" FOREIGN KEY ("syllabusId") REFERENCES "Syllabus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyllabusTopic" ADD CONSTRAINT "SyllabusTopic_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "SyllabusSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportFile" ADD CONSTRAINT "ImportFile_importJobId_fkey" FOREIGN KEY ("importJobId") REFERENCES "ImportJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Partial Unique Index: prevent duplicate active applications per (userId, recruitmentId) while preserving archived history
CREATE UNIQUE INDEX "UserApplication_active_user_recruitment_key" ON "UserApplication"("userId", "recruitmentId") WHERE "isArchived" = false;
