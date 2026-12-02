import { CmsEntityType, CmsRecruitmentDocument, CmsSchemaVersion } from "@/lib/cms/schema";
import { RecruitmentCategory } from "@/types/examprofile";

export interface RecruitmentTemplate {
  id: string;
  name: string;
  schemaVersion: CmsSchemaVersion;
  entityType: CmsEntityType;
  description: string;
  requiredFields: string[];
  optionalFields: string[];
  fieldTypes: Record<string, string>;
  validationConstraints: string[];
  supportedModules: string[];
  versionHistory: Array<{ version: string; date: string; note: string }>;
  exampleJson: CmsRecruitmentDocument;
}

const BASE_REQUIRED_FIELDS = [
  "schema_version",
  "entity_type",
  "examination_id",
  "recruitment_cycle_id",
  "recruitment.title",
  "recruitment.year",
  "recruitment.advt_number",
  "recruitment.organization_id",
  "recruitment.category",
  "recruitment.application_start",
  "recruitment.application_end",
  "recruitment.summary",
];

const BASE_OPTIONAL_FIELDS = [
  "workflow_state",
  "recruitment.slug",
  "recruitment.application_fee_gen",
  "recruitment.application_fee_res",
  "posts[]",
  "selection_process[]",
  "important_dates[]",
  "cutoffs[]",
  "syllabus[]",
  "official_sources[]",
];

const BASE_FIELD_TYPES: Record<string, string> = {
  schema_version: '"1.0" | "1.1" | "2.0"',
  entity_type: "CmsEntityType",
  examination_id: "string",
  recruitment_cycle_id: "string",
  "recruitment.year": "integer (2015–2040)",
  "recruitment.total_vacancies": "integer | null",
  "posts[].post_slug": "kebab-case string",
  "posts[].vacancies.total": "integer | null",
  "cutoffs[].marks": "number | null",
};

function createBaseExample(opts: {
  examId: string;
  cycleId: string;
  title: string;
  advt: string;
  orgId: string;
  category: RecruitmentCategory;
  dept: string;
  state: string;
  multiPost?: boolean;
  physical?: string;
}): CmsRecruitmentDocument {
  const posts = opts.multiPost
    ? [
        {
          post_slug: "primary-executive-post",
          post_name: `${opts.category} Executive Officer (Demo)`,
          department: opts.dept,
          ministry: "Concerned Ministry / Dept.",
          posting_locations: opts.state,
          responsibilities: "Core executive, supervisory, and administrative duties.",
          promotion_hierarchy: ["Junior Scale", "Senior Scale", "Selection Grade"],
          salary: {
            pay_level: "Level 7",
            basic_pay: 44900,
            allowances: "DA, HRA, TA",
            deductions: "NPS, CGHS",
            gross_estimate: 82000,
            in_hand_estimate: 71500,
            is_estimate: true,
          },
          vacancies: { ur: 200, obc: 135, ews: 50, sc: 75, st: 40, pwbd: 20, total: 500 },
          eligibility: {
            min_age: 20,
            max_age: 30,
            age_reference_date: "2026-08-01",
            required_education: "GRADUATE" as const,
            qualification_deadline: "2026-12-28",
            physical_standards: opts.physical ?? null,
            notes: ["Demo template rule"],
          },
        },
        {
          post_slug: "assistant-cadre-post",
          post_name: `${opts.category} Assistant Cadre (Demo)`,
          department: opts.dept,
          salary: {
            pay_level: "Level 5",
            basic_pay: 29200,
            gross_estimate: 54000,
            in_hand_estimate: 47500,
            is_estimate: true,
          },
          vacancies: { ur: 320, obc: 215, ews: 80, sc: 120, st: 65, pwbd: 30, total: 800 },
          eligibility: {
            min_age: 18,
            max_age: 27,
            age_reference_date: "2026-08-01",
            required_education: "GRADUATE" as const,
          },
        },
      ]
    : [
        {
          post_slug: "general-cadre-post",
          post_name: `${opts.title} General Cadre`,
          department: opts.dept,
          salary: {
            pay_level: "Level 6",
            basic_pay: 35400,
            gross_estimate: 64000,
            in_hand_estimate: 56200,
            is_estimate: true,
          },
          vacancies: { ur: 400, obc: 270, ews: 100, sc: 150, st: 80, pwbd: 40, total: 1000 },
          eligibility: {
            min_age: 18,
            max_age: 30,
            age_reference_date: "2026-08-01",
            required_education: "GRADUATE" as const,
            physical_standards: opts.physical ?? null,
          },
        },
      ];

  const totalVac = posts.reduce((s, p) => s + (p.vacancies?.total ?? 0), 0);

  return {
    schema_version: "2.0",
    entity_type: "recruitment_cycle",
    examination_id: opts.examId,
    recruitment_cycle_id: opts.cycleId,
    workflow_state: "DRAFT",
    recruitment: {
      slug: opts.cycleId,
      title: opts.title,
      year: 2026,
      advt_number: opts.advt,
      organization_id: opts.orgId,
      category: opts.category,
      department: opts.dept,
      state: opts.state,
      status: "UPCOMING",
      total_vacancies: totalVac,
      application_fee_gen: 100,
      application_fee_res: 0,
      notification_date: "2026-12-01",
      application_start: "2026-12-05",
      application_end: "2026-12-28",
      exam_date_text: "Mar 2027 (Tentative)",
      summary: `Structured JSON template for ${opts.title} (Demo — Not Official).`,
      verification_status: "ILLUSTRATIVE_DEMO",
    },
    posts,
    selection_process: [
      {
        stage_id: "stage-1",
        order: 1,
        name: "Preliminary / CBT-1",
        mode: "Computer Based Test",
        duration: "60 Minutes",
        total_marks: 200,
        negative_mark: "0.50",
        description: "Objective screening test.",
      },
      {
        stage_id: "stage-2",
        order: 2,
        name: "Mains / CBT-2",
        mode: "Computer Based Test",
        duration: "150 Minutes",
        total_marks: 390,
        negative_mark: "1.00",
        description: "Merit-deciding written/CBT stage.",
      },
    ],
    important_dates: [
      {
        date_id: "d-start",
        label: "Application Opens",
        event_type: "APPLICATION_START",
        date: "2026-12-05",
        is_tentative: false,
      },
      {
        date_id: "d-end",
        label: "Last Date to Apply",
        event_type: "APPLICATION_END",
        date: "2026-12-28",
        is_tentative: false,
      },
    ],
    cutoffs: [
      {
        cutoff_id: "cut-2025-ur",
        year: 2025,
        stage: "Prelims",
        post_slug: null,
        category: "UR",
        marks: 145.5,
        max_marks: 200,
        methodology: "Normalized exam-level qualifying cutoff",
      },
    ],
    syllabus: [
      {
        subject: "General Studies & Aptitude",
        units: [
          {
            unit: "Unit 1: Core Concepts",
            topics: ["Quantitative Reasoning", "Polity & Economy", "Current Affairs"],
          },
        ],
      },
    ],
    official_sources: [
      {
        source_id: "src-1",
        title: `${opts.title} Official Notification`,
        source_type: "Notification PDF",
        url: "https://ssc.gov.in",
        publication_date: "2026-12-01",
        verification_status: "ILLUSTRATIVE_DEMO",
      },
    ],
  };
}

export const RECRUITMENT_TEMPLATES: RecruitmentTemplate[] = [
  {
    id: "tpl-ssc",
    name: "SSC Examination",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "Multi-post central Group B/C template (CGL, CHSL, CPO, MTS) with Tier-I/II & CPT.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["application_start <= application_end", "Unique post_slug per cycle"],
    supportedModules: ["Posts & Salary", "Vacancies", "Eligibility", "Cutoffs", "Syllabus"],
    versionHistory: [
      { version: "2.0", date: "2026-12-01", note: "Added syllabus & post-level eligibility" },
      { version: "1.1", date: "2026-10-15", note: "Added nullable cutoffs & workflow_state" },
    ],
    exampleJson: createBaseExample({
      examId: "exam-ssc-cgl",
      cycleId: "ssc-cgl-2027-draft",
      title: "SSC CGL 2027 (Template Draft)",
      advt: "DEMO/SSC/CGL/2027",
      orgId: "org-ssc",
      category: "SSC",
      dept: "Central Ministries",
      state: "All India",
      multiPost: true,
    }),
  },
  {
    id: "tpl-upsc",
    name: "UPSC Examination",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "All India Services & Central Services template (Prelims, Mains, Personality Test).",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Valid official upsc.gov.in source recommended"],
    supportedModules: ["Posts & Salary", "Selection Process", "Cutoffs", "Syllabus"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-upsc-cse",
      cycleId: "upsc-cse-2027-draft",
      title: "UPSC Civil Services 2027 (Template)",
      advt: "DEMO/UPSC/CSE/2027",
      orgId: "org-upsc",
      category: "UPSC",
      dept: "IAS / IPS / IFS",
      state: "All India",
      multiPost: true,
    }),
  },
  {
    id: "tpl-state-psc",
    name: "State PSC Examination",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "State civil services template (BPSC, UPPSC, MPPSC) with domicile & SDM/DSP posts.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Specify state domicile rules where applicable"],
    supportedModules: ["Posts & Salary", "Vacancies", "Eligibility", "Cutoffs"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-bpsc-cce",
      cycleId: "bpsc-72-cce-2027",
      title: "BPSC 72nd Integrated CCE 2027 (Template)",
      advt: "DEMO/BPSC/72-CCE/2027",
      orgId: "org-bpsc",
      category: "BPSC",
      dept: "Bihar State Services",
      state: "Bihar",
      multiPost: true,
    }),
  },
  {
    id: "tpl-railway",
    name: "Railway Recruitment",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "RRB CEN template (NTPC, ALP, JE) with CBT-1/CBT-2/CBAT & medical standards.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Include medical standard in post eligibility"],
    supportedModules: ["Posts & Salary", "Vacancies", "Selection Process"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-rrb-ntpc",
      cycleId: "rrb-ntpc-2027",
      title: "RRB NTPC 2027 (Template)",
      advt: "DEMO/CEN-01/2027",
      orgId: "org-rrb",
      category: "RAILWAY",
      dept: "Indian Railways",
      state: "All India",
      multiPost: true,
      physical: "A-2 / B-2 Railway Medical Standard",
    }),
  },
  {
    id: "tpl-banking",
    name: "Banking Recruitment",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "IBPS / SBI PO & Clerk template with Prelims, Mains, Interview & language proficiency.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Check JMGS-I vs Clerical pay scales"],
    supportedModules: ["Posts & Salary", "Selection Process", "Cutoffs"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-ibps-po",
      cycleId: "ibps-po-xvi-2027",
      title: "IBPS PO XVI 2027 (Template)",
      advt: "DEMO/IBPS/PO-XVI/2027",
      orgId: "org-ibps",
      category: "BANKING",
      dept: "Public Sector Banks",
      state: "All India",
    }),
  },
  {
    id: "tpl-police",
    name: "Police Recruitment",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "Constable / SI uniformed recruitment with PST/PET & height/chest standards.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Physical standards required for uniformed posts"],
    supportedModules: ["Eligibility", "Selection Process", "Vacancies"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-csbc-constable",
      cycleId: "bihar-police-2027",
      title: "State Police Constable 2027 (Template)",
      advt: "DEMO/POLICE/2027",
      orgId: "org-csbc",
      category: "BIHAR_STATE",
      dept: "Home (Police)",
      state: "Bihar",
      physical: "Height 165 cm (M) / 155 cm (F); Running & Shot Put PET.",
    }),
  },
  {
    id: "tpl-teaching",
    name: "Teaching Recruitment",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "KVS / BPSC TRE PRT, TGT & PGT template with CTET/STET & B.Ed conditions.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Specify CTET/STET requirements in post notes"],
    supportedModules: ["Posts & Salary", "Vacancies", "Eligibility"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-kvs-prt",
      cycleId: "kvs-teaching-2027",
      title: "KVS Teaching Recruitment 2027 (Template)",
      advt: "DEMO/KVS/2027",
      orgId: "org-kvs",
      category: "TEACHING",
      dept: "Ministry of Education",
      state: "All India",
      multiPost: true,
    }),
  },
  {
    id: "tpl-psu",
    name: "PSU Recruitment",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "Maharatna/Navratna PSU Executive Trainee template (IDA pay scale & GATE score).",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Include GATE/CBT requirement"],
    supportedModules: ["Posts & Salary", "Eligibility", "Cutoffs"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-ntpc-et",
      cycleId: "ntpc-et-2027",
      title: "PSU Executive Trainee 2027 (Template)",
      advt: "DEMO/PSU/ET/2027",
      orgId: "org-ntpc",
      category: "PSU",
      dept: "Power & Energy PSU",
      state: "All India",
    }),
  },
  {
    id: "tpl-single-post",
    name: "Single-Post Recruitment",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "Streamlined template for single-cadre direct recruitments.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Exactly 1 post entry recommended"],
    supportedModules: ["Overview", "Vacancies", "Eligibility"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-rrb-alp",
      cycleId: "single-post-2027",
      title: "Single-Post Direct Recruitment 2027 (Template)",
      advt: "DEMO/SINGLE/2027",
      orgId: "org-rrb",
      category: "RAILWAY",
      dept: "Technical Cadre",
      state: "All India",
      multiPost: false,
    }),
  },
  {
    id: "tpl-multi-post",
    name: "Multi-Post Recruitment",
    schemaVersion: "2.0",
    entityType: "recruitment_cycle",
    description: "Full multi-post combined competitive template with independent post rules & cutoffs.",
    requiredFields: BASE_REQUIRED_FIELDS,
    optionalFields: BASE_OPTIONAL_FIELDS,
    fieldTypes: BASE_FIELD_TYPES,
    validationConstraints: ["Unique post_slug per post", "Separate post-level cutoffs supported"],
    supportedModules: ["Posts & Salary", "Vacancies", "Eligibility", "Cutoffs", "Syllabus"],
    versionHistory: [{ version: "2.0", date: "2026-12-01", note: "Initial 2.0 release" }],
    exampleJson: createBaseExample({
      examId: "exam-bssc-cgl",
      cycleId: "multi-post-2027",
      title: "Combined Multi-Post Recruitment 2027 (Template)",
      advt: "DEMO/MULTI/2027",
      orgId: "org-bssc",
      category: "BIHAR_STATE",
      dept: "State Secretariat",
      state: "Bihar",
      multiPost: true,
    }),
  },
];
