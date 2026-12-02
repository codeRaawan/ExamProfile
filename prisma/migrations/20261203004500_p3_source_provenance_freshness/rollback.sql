-- Rollback for 20261203004500_p3_source_provenance_freshness
DROP TABLE IF EXISTS "FieldProvenanceHistory";
DROP TABLE IF EXISTS "FieldProvenance";
DROP TABLE IF EXISTS "ResearchBacklogItem";

DROP INDEX IF EXISTS "OfficialSource_status_idx";
DROP INDEX IF EXISTS "OfficialSource_freshnessStatus_idx";
DROP INDEX IF EXISTS "OfficialSource_classification_idx";
DROP INDEX IF EXISTS "OfficialSource_postId_idx";
DROP INDEX IF EXISTS "OfficialSource_examinationId_idx";
DROP INDEX IF EXISTS "OfficialSource_organizationId_idx";
DROP INDEX IF EXISTS "OfficialSource_recruitmentId_idx";

ALTER TABLE "OfficialSource"
DROP COLUMN IF EXISTS "notes",
DROP COLUMN IF EXISTS "isArchived",
DROP COLUMN IF EXISTS "freshnessStatus",
DROP COLUMN IF EXISTS "nextReviewDate",
DROP COLUMN IF EXISTS "lastSuccessfulCheckAt",
DROP COLUMN IF EXISTS "lastCheckedAt",
DROP COLUMN IF EXISTS "accessDate",
DROP COLUMN IF EXISTS "trustLevel",
DROP COLUMN IF EXISTS "classification",
DROP COLUMN IF EXISTS "sourceOrganization",
DROP COLUMN IF EXISTS "postId",
DROP COLUMN IF EXISTS "examinationId",
DROP COLUMN IF EXISTS "organizationId";

DROP TYPE IF EXISTS "ProvenanceVerificationStatus";
DROP TYPE IF EXISTS "FreshnessStatus";
DROP TYPE IF EXISTS "SourceClassification";
