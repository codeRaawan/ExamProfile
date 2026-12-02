import { z } from "zod";

export const SUPPORTED_SCHEMA_VERSIONS = ["1.0", "1.1", "2.0"] as const;
export type CmsSchemaVersion = (typeof SUPPORTED_SCHEMA_VERSIONS)[number];

export const CMS_ENTITY_TYPES = [
  "examination",
  "recruitment_cycle",
  "recruitment_post",
  "recruitment_vacancies",
  "recruitment_salary",
  "eligibility_rules",
  "recruitment_cutoffs",
  "syllabus",
  "selection_process",
  "important_dates",
  "official_documents",
  "official_sources",
] as const;

export type CmsEntityType = (typeof CMS_ENTITY_TYPES)[number];

export type PublishingWorkflowState =
  | "DRAFT"
  | "VALIDATING"
  | "VALIDATED"
  | "PREVIEW_READY"
  | "PENDING_VERIFICATION"
  | "APPROVED"
  | "PUBLISHED";

export const cmsPostVacancySchema = z
  .object({
    ur: z.number().int().min(0).nullable(),
    obc: z.number().int().min(0).nullable(),
    ews: z.number().int().min(0).nullable(),
    sc: z.number().int().min(0).nullable(),
    st: z.number().int().min(0).nullable(),
    pwbd: z.number().int().min(0).nullable().optional(),
    total: z.number().int().min(0).nullable(),
  })
  .strict();

export const cmsPostSalarySchema = z
  .object({
    pay_level: z.string().min(1),
    basic_pay: z.number().min(0),
    allowances: z.string().optional(),
    deductions: z.string().optional(),
    gross_estimate: z.number().min(0).nullable().optional(),
    in_hand_estimate: z.number().min(0).nullable().optional(),
    is_estimate: z.boolean().default(true),
  })
  .strict();

export const cmsPostEligibilitySchema = z
  .object({
    min_age: z.number().int().min(14).max(65),
    max_age: z.number().int().min(18).max(70),
    age_reference_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    required_education: z.enum([
      "TENTH",
      "TWELFTH",
      "DIPLOMA",
      "GRADUATE",
      "POST_GRADUATE",
      "PHD",
    ]),
    qualification_deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    physical_standards: z.string().nullable().optional(),
    gender_required: z.enum(["Male", "Female", "Any"]).optional(),
    domicile_state: z.string().nullable().optional(),
    notes: z.array(z.string()).optional(),
  })
  .strict();

export const cmsPostSchema = z
  .object({
    post_slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
    post_name: z.string().min(2),
    department: z.string().min(2),
    ministry: z.string().optional(),
    posting_locations: z.string().optional(),
    responsibilities: z.string().optional(),
    promotion_hierarchy: z.array(z.string()).optional(),
    salary: cmsPostSalarySchema.optional(),
    vacancies: cmsPostVacancySchema.optional(),
    eligibility: cmsPostEligibilitySchema.optional(),
  })
  .strict();

export const cmsStageSchema = z
  .object({
    stage_id: z.string().min(1),
    order: z.number().int().min(1),
    name: z.string().min(2),
    mode: z.string().min(2),
    duration: z.string().min(2),
    total_marks: z.number().min(0),
    negative_mark: z.string().nullable().optional(),
    description: z.string().optional(),
  })
  .strict();

export const cmsDateSchema = z
  .object({
    date_id: z.string().min(1),
    label: z.string().min(2),
    event_type: z.enum([
      "NOTIFICATION",
      "APPLICATION_START",
      "APPLICATION_END",
      "FEE_DEADLINE",
      "CORRECTION",
      "ADMIT_CARD",
      "EXAM",
      "RESULT",
    ]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    is_tentative: z.boolean().default(false),
  })
  .strict();

export const cmsCutoffSchema = z
  .object({
    cutoff_id: z.string().min(1),
    year: z.number().int().min(2000).max(2040),
    stage: z.string().min(1),
    post_slug: z.string().nullable().optional(),
    category: z.enum(["UR", "OBC", "EWS", "SC", "ST"]),
    marks: z.number().min(0).nullable(),
    max_marks: z.number().min(1),
    methodology: z.string().optional(),
  })
  .strict();

export const cmsSourceSchema = z
  .object({
    source_id: z.string().min(1),
    title: z.string().min(2),
    source_type: z.enum([
      "Notification PDF",
      "Syllabus",
      "Previous Paper",
      "Answer Key",
      "Result",
      "Cutoff PDF",
      "Portal",
    ]),
    url: z.string().url(),
    publication_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    verification_status: z.enum(["VERIFIED", "UNVERIFIED", "ILLUSTRATIVE_DEMO"]),
  })
  .strict();

export const cmsSyllabusSubjectSchema = z
  .object({
    subject: z.string().min(1),
    units: z.array(
      z
        .object({
          unit: z.string().min(1),
          topics: z.array(z.string().min(1)),
        })
        .strict()
    ),
  })
  .strict();

export const cmsRecruitmentDocumentSchema = z
  .object({
    schema_version: z.enum(SUPPORTED_SCHEMA_VERSIONS),
    entity_type: z.enum(CMS_ENTITY_TYPES),
    examination_id: z.string().min(2),
    recruitment_cycle_id: z.string().min(2),
    workflow_state: z
      .enum([
        "DRAFT",
        "VALIDATING",
        "VALIDATED",
        "PREVIEW_READY",
        "PENDING_VERIFICATION",
        "APPROVED",
        "PUBLISHED",
      ])
      .optional(),
    recruitment: z
      .object({
        slug: z.string().min(2).regex(/^[a-z0-9-]+$/).optional(),
        title: z.string().min(3),
        year: z.number().int().min(2015).max(2040),
        advt_number: z.string().min(2),
        organization_id: z.string().min(2),
        category: z.enum([
          "SSC",
          "UPSC",
          "RAILWAY",
          "BANKING",
          "BPSC",
          "BIHAR_STATE",
          "OTHER_STATE_PSC",
          "DEFENCE",
          "TEACHING",
          "PSU",
        ]),
        department: z.string().min(2),
        state: z.string().min(2),
        status: z.enum(["UPCOMING", "ACTIVE", "CLOSED", "RESULT_ANNOUNCED", "ARCHIVED"]),
        total_vacancies: z.number().int().min(0).nullable(),
        application_fee_gen: z.number().min(0).nullable().optional(),
        application_fee_res: z.number().min(0).nullable().optional(),
        notification_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        application_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        application_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        exam_date_text: z.string().optional(),
        summary: z.string().min(5),
        verification_status: z
          .enum(["VERIFIED", "UNVERIFIED", "ILLUSTRATIVE_DEMO"])
          .default("UNVERIFIED"),
      })
      .strict()
      .optional(),
    posts: z.array(cmsPostSchema).optional(),
    selection_process: z.array(cmsStageSchema).optional(),
    important_dates: z.array(cmsDateSchema).optional(),
    cutoffs: z.array(cmsCutoffSchema).optional(),
    syllabus: z.array(cmsSyllabusSubjectSchema).optional(),
    official_sources: z.array(cmsSourceSchema).optional(),
  })
  .strict();

export type CmsRecruitmentDocument = z.infer<typeof cmsRecruitmentDocumentSchema>;

export interface SchemaMigrationRecord {
  fromVersion: CmsSchemaVersion;
  toVersion: CmsSchemaVersion;
  description: string;
  changes: string[];
}

export const SCHEMA_MIGRATION_HISTORY: SchemaMigrationRecord[] = [
  {
    fromVersion: "1.0",
    toVersion: "1.1",
    description: "Added explicit nullable cutoff marks & workflow_state metadata.",
    changes: [
      "Added optional workflow_state field (defaults to DRAFT).",
      "Normalized missing cutoff marks to null instead of 0.",
    ],
  },
  {
    fromVersion: "1.1",
    toVersion: "2.0",
    description: "Added structured syllabus hierarchy and post-level eligibility notes.",
    changes: [
      "Added optional syllabus[] array with subject/unit/topic structure.",
      "Updated schema_version to 2.0.",
    ],
  },
];

/**
 * Explicit, tested migration from legacy 1.0 or 1.1 JSON documents to 2.0.
 * Never silently reinterprets old data.
 */
export function migrateCmsDocumentToLatest(rawDoc: Record<string, unknown>): {
  migrated: Record<string, unknown>;
  appliedSteps: string[];
} {
  const copy: Record<string, unknown> = structuredClone(rawDoc);
  const appliedSteps: string[] = [];

  if (copy.schema_version === "1.0") {
    if (!copy.workflow_state) {
      copy.workflow_state = "DRAFT";
    }
    copy.schema_version = "1.1";
    appliedSteps.push("1.0 -> 1.1: initialized workflow_state='DRAFT'");
  }

  if (copy.schema_version === "1.1") {
    if (!copy.syllabus) {
      copy.syllabus = [];
    }
    copy.schema_version = "2.0";
    appliedSteps.push("1.1 -> 2.0: initialized syllabus=[]");
  }

  return { migrated: copy, appliedSteps };
}
