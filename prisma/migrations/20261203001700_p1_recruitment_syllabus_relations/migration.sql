-- AlterTable
ALTER TABLE "Syllabus" ADD COLUMN IF NOT EXISTS "changeNote" TEXT,
ADD COLUMN IF NOT EXISTS "effectiveYear" INTEGER,
ADD COLUMN IF NOT EXISTS "isHistorical" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "recruitmentId" TEXT,
ADD COLUMN IF NOT EXISTS "sourceUrl" TEXT,
ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'ILLUSTRATIVE_DEMO';

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Syllabus_recruitmentId_idx" ON "Syllabus"("recruitmentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Syllabus_examinationId_version_idx" ON "Syllabus"("examinationId", "version");

-- AddForeignKey
ALTER TABLE "Syllabus" ADD CONSTRAINT "Syllabus_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "Examination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Syllabus" ADD CONSTRAINT "Syllabus_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreviousYearPaper" ADD CONSTRAINT "PreviousYearPaper_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "Examination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
