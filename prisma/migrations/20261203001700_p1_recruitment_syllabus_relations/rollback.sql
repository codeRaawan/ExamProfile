-- Rollback for 20261203001700_p1_recruitment_syllabus_relations
ALTER TABLE "PreviousYearPaper" DROP CONSTRAINT IF EXISTS "PreviousYearPaper_examinationId_fkey";
ALTER TABLE "Syllabus" DROP CONSTRAINT IF EXISTS "Syllabus_recruitmentId_fkey";
ALTER TABLE "Syllabus" DROP CONSTRAINT IF EXISTS "Syllabus_examinationId_fkey";

DROP INDEX IF EXISTS "Syllabus_examinationId_version_idx";
DROP INDEX IF EXISTS "Syllabus_recruitmentId_idx";

ALTER TABLE "Syllabus" DROP COLUMN IF EXISTS "verificationStatus",
DROP COLUMN IF EXISTS "updatedAt",
DROP COLUMN IF EXISTS "sourceUrl",
DROP COLUMN IF EXISTS "recruitmentId",
DROP COLUMN IF EXISTS "isHistorical",
DROP COLUMN IF EXISTS "effectiveYear",
DROP COLUMN IF EXISTS "changeNote";
