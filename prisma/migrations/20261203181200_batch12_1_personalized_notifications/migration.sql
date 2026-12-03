-- CreateEnum
CREATE TYPE "NotificationEventType" AS ENUM ('NEW_RECRUITMENT_NOTIFICATION', 'APPLICATION_START_DATE_ANNOUNCED', 'APPLICATION_DEADLINE_CHANGED', 'APPLICATION_DEADLINE_EXTENDED', 'APPLICATION_DEADLINE_APPROACHING', 'VACANCY_UPDATED', 'ELIGIBILITY_UPDATED', 'EXAM_DATE_ANNOUNCED', 'EXAM_DATE_CHANGED', 'ADMIT_CARD_AVAILABLE', 'ANSWER_KEY_AVAILABLE', 'RESULT_DECLARED', 'CUTOFF_UPDATED', 'SYLLABUS_UPDATED', 'OFFICIAL_NOTICE_ADDED', 'RECRUITMENT_CANCELLED');

-- CreateTable
CREATE TABLE "RecruitmentNotificationEvent" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "organizationId" TEXT,
    "examinationId" TEXT,
    "eventType" "NotificationEventType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "sourceVerificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO',
    "changedField" TEXT,
    "oldValue" TEXT,
    "newValue" TEXT,
    "targetTab" TEXT,
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitmentNotificationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "reminderDedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentNotificationEvent_dedupeKey_key" ON "RecruitmentNotificationEvent"("dedupeKey");

-- CreateIndex
CREATE INDEX "RecruitmentNotificationEvent_recruitmentId_createdAt_idx" ON "RecruitmentNotificationEvent"("recruitmentId", "createdAt");

-- CreateIndex
CREATE INDEX "RecruitmentNotificationEvent_eventType_idx" ON "RecruitmentNotificationEvent"("eventType");

-- CreateIndex
CREATE INDEX "CandidateNotification_userId_isRead_createdAt_idx" ON "CandidateNotification"("userId", "isRead", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateNotification_userId_eventId_key" ON "CandidateNotification"("userId", "eventId");

-- AddForeignKey
ALTER TABLE "RecruitmentNotificationEvent" ADD CONSTRAINT "RecruitmentNotificationEvent_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateNotification" ADD CONSTRAINT "CandidateNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateNotification" ADD CONSTRAINT "CandidateNotification_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "RecruitmentNotificationEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

