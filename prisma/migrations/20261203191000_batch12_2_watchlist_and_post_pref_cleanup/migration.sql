-- Batch 12.2: Migrate any remaining INTERESTED applications into Bookmark (Watchlist),
-- remove INTERESTED from ApplicationStatus, and drop unused UserPostPreference table.

INSERT INTO "Bookmark" ("id", "userId", "recruitmentId", "createdAt")
SELECT 'bm_' || ua."id", ua."userId", ua."recruitmentId", COALESCE(ua."createdAt", NOW())
FROM "UserApplication" ua
WHERE ua."status" = 'INTERESTED' AND ua."isArchived" = false
ON CONFLICT ("userId", "recruitmentId") DO NOTHING;

DELETE FROM "UserApplication" WHERE "status" = 'INTERESTED';

ALTER TABLE "UserApplication" ALTER COLUMN "status" DROP DEFAULT;
CREATE TYPE "ApplicationStatus_new" AS ENUM (
  'NOT_APPLIED',
  'APPLIED',
  'ADMIT_CARD_RELEASED',
  'EXAMINATION_SCHEDULED',
  'APPEARED',
  'RESULT_AWAITED',
  'SELECTED',
  'REJECTED'
);
ALTER TABLE "UserApplication" ALTER COLUMN "status" TYPE "ApplicationStatus_new" USING ("status"::text::"ApplicationStatus_new");
ALTER TYPE "ApplicationStatus" RENAME TO "ApplicationStatus_old";
ALTER TYPE "ApplicationStatus_new" RENAME TO "ApplicationStatus";
DROP TYPE "ApplicationStatus_old";
ALTER TABLE "UserApplication" ALTER COLUMN "status" SET DEFAULT 'APPLIED';

DROP TABLE IF EXISTS "UserPostPreference";
