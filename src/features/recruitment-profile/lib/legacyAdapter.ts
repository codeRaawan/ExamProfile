import { PostCutoff, Recruitment, RecruitmentPost } from "@/types/examprofile";
import { DrpeProfileDocument } from "../schemas/drpeSchema";

export function buildDrpeFromLegacyRecruitment(
  recruitment: Recruitment,
  posts: RecruitmentPost[] = [],
  postCutoffs: PostCutoff[] = []
): DrpeProfileDocument {
  return {
    schemaVersion: "1.0.0",
    profile: {
      recruitmentId: recruitment.id,
      title: recruitment.title,
      description: recruitment.summary,
      status: recruitment.verificationStatus === "VERIFIED" ? "VERIFIED" : "DRAFT",
    },
    layout: {
      tabs: [
        {
          id: "overview",
          title: "Overview",
          slug: "overview",
          icon: "file-text",
          order: 1,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "overview-summary",
              title: "Recruitment Snapshot",
              order: 1,
              visible: true,
              components: [
                {
                  type: "hero",
                  title: recruitment.title,
                  subtitle: recruitment.summary,
                  badge: recruitment.advtNumber,
                  highlights: [
                    `Department: ${recruitment.department}`,
                    `Pay Level: ${recruitment.payLevel}`,
                    `Exam Schedule: ${recruitment.examDateText}`,
                  ],
                  visible: true,
                },
                {
                  type: "stat_cards",
                  items: [
                    { label: "Total Vacancies", value: recruitment.totalVacancies, tone: "violet" },
                    { label: "Basic Pay", value: `₹${recruitment.basicPay.toLocaleString("en-IN")}` },
                    { label: "Est. In-Hand", value: `₹${recruitment.estimatedInHand.toLocaleString("en-IN")}`, tone: "success" },
                    { label: "Last Date", value: recruitment.applicationEnd },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "posts-salary",
          title: "Posts & Salary",
          slug: "posts-salary",
          icon: "briefcase",
          order: 2,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "posts-directory",
              title: "Posts & Pay Scale",
              order: 1,
              visible: true,
              components: [
                {
                  type: "post_list",
                  posts: posts.map((p) => ({
                    postId: p.id,
                    slug: p.slug,
                    postName: p.postName,
                    department: p.department,
                    payLevel: p.salary.payLevel,
                    vacancies: p.vacancy.total ?? undefined,
                    summary: p.responsibilities,
                    href: `/jobs/${recruitment.slug}/posts/${p.slug}`,
                  })),
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "vacancies",
          title: "Vacancies",
          slug: "vacancies",
          icon: "users",
          order: 3,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "vacancy-table-section",
              title: "Post-wise & Category-wise Vacancies",
              order: 1,
              visible: true,
              components: [
                {
                  type: "table",
                  columns: [
                    { key: "postName", label: "Post", align: "left", format: "text" },
                    { key: "department", label: "Department", align: "left", format: "text" },
                    { key: "ur", label: "UR", align: "right", format: "number" },
                    { key: "obc", label: "OBC", align: "right", format: "number" },
                    { key: "sc", label: "SC", align: "right", format: "number" },
                    { key: "st", label: "ST", align: "right", format: "number" },
                    { key: "ews", label: "EWS", align: "right", format: "number" },
                    { key: "total", label: "Total", align: "right", format: "number" },
                  ],
                  rows: (recruitment.vacancies ?? []).map((v) => ({
                    postName: v.postName,
                    department: v.department,
                    ur: v.ur,
                    obc: v.obc,
                    sc: v.sc,
                    st: v.st,
                    ews: v.ews,
                    total: v.total,
                  })),
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "eligibility",
          title: "Eligibility",
          slug: "eligibility",
          icon: "shield-check",
          order: 4,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "eligibility-rules-section",
              title: "Age & Qualification Rules",
              order: 1,
              visible: true,
              components: [
                {
                  type: "accordion",
                  items:
                    (recruitment.eligibilityRules ?? []).length > 0
                      ? (recruitment.eligibilityRules ?? []).map((rule) => ({
                          heading: `${rule.postName ?? "General Cadre"} (Age ${rule.minAge}–${rule.maxAge})`,
                          body: `Required Education: ${rule.requiredEducation}. Cutoff Date: ${rule.ageReferenceDate}. Relaxations: OBC +${rule.relaxationObc}y, SC/ST +${rule.relaxationScSt}y, PwBD +${rule.relaxationPwbd}y. ${(rule.customConditions ?? []).join(" ")}`,
                          defaultOpen: true,
                        }))
                      : [
                          {
                            heading: "Eligibility Rules Pending",
                            body: "No eligibility rules configured yet.",
                            defaultOpen: true,
                          },
                        ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "selection-process",
          title: "Selection Process",
          slug: "selection-process",
          icon: "list-checks",
          order: 5,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "selection-stages-section",
              title: "Examination & Selection Stages",
              order: 1,
              visible: true,
              components: [
                {
                  type: "table",
                  columns: [
                    { key: "order", label: "#", align: "center", format: "number" },
                    { key: "name", label: "Stage", align: "left", format: "text" },
                    { key: "mode", label: "Mode", align: "left", format: "text" },
                    { key: "duration", label: "Duration", align: "left", format: "text" },
                    { key: "totalMarks", label: "Marks", align: "right", format: "number" },
                  ],
                  rows: (recruitment.stages ?? []).map((s) => ({
                    order: s.order,
                    name: s.name,
                    mode: s.mode,
                    duration: s.duration,
                    totalMarks: s.totalMarks,
                  })),
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "cutoffs",
          title: "Cutoffs",
          slug: "cutoffs",
          icon: "bar-chart-3",
          order: 6,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "cutoff-history-section",
              title: "Historical Cutoffs",
              order: 1,
              visible: true,
              components: [
                {
                  type: "table",
                  columns: [
                    { key: "year", label: "Year", align: "center", format: "number" },
                    { key: "stage", label: "Stage", align: "left", format: "text" },
                    { key: "category", label: "Category", align: "center", format: "text" },
                    { key: "marks", label: "Cutoff", align: "right", format: "number" },
                    { key: "maxMarks", label: "Max Marks", align: "right", format: "number" },
                  ],
                  rows: [
                    ...(recruitment.cutoffs ?? []).map((c) => ({
                      year: c.year,
                      stage: c.stage,
                      category: c.category,
                      marks: c.marks,
                      maxMarks: c.maxMarks,
                    })),
                    ...postCutoffs.map((pc) => ({
                      year: pc.year,
                      stage: pc.stage,
                      category: pc.category,
                      marks: pc.cutoffValue ?? 0,
                      maxMarks: pc.maxMarks,
                    })),
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "important-dates",
          title: "Important Dates",
          slug: "important-dates",
          icon: "calendar",
          order: 7,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "dates-timeline-section",
              title: "Recruitment Timeline",
              order: 1,
              visible: true,
              components: [
                {
                  type: "timeline",
                  events:
                    (recruitment.dates ?? []).length > 0
                      ? (recruitment.dates ?? []).map((d) => ({
                          label: d.label,
                          dateText: d.date,
                          status: d.isTentative ? "tentative" : "upcoming",
                        }))
                      : [
                          {
                            label: "Application Deadline",
                            dateText: recruitment.applicationEnd || "TBD",
                            status: "upcoming",
                          },
                        ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "documents",
          title: "Documents",
          slug: "documents",
          icon: "folder-open",
          order: 8,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "official-documents-section",
              title: "Official Sources & Notices",
              order: 1,
              visible: true,
              components: [
                {
                  type: "document_list",
                  documents: (recruitment.sources ?? []).map((s) => ({
                    title: s.title,
                    docType: s.sourceType,
                    url: s.url,
                    publishedAt: s.publicationDate,
                    verificationStatus: s.status,
                  })),
                  visible: true,
                },
              ],
            },
          ],
        },
      ],
    },
    data: {
      advtNumber: recruitment.advtNumber,
      isDemoData: recruitment.isDemoData,
    },
    sources: (recruitment.sources ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url,
      sourceType: s.sourceType,
      publishedAt: s.publicationDate,
      lastVerifiedAt: s.lastVerifiedDate,
      verificationStatus: s.status === "VERIFIED" ? "VERIFIED" : "ILLUSTRATIVE_DEMO",
    })),
    metadata: {
      importMode: "CREATE",
      createdAt: null,
      updatedAt: null,
    },
  };
}

export type DrpeTemplateKind =
  | "complete_profile"
  | "custom_tab"
  | "vacancy_section"
  | "cutoff_section"
  | "important_dates_tab";

export function generateDrpeTemplate(
  kind: DrpeTemplateKind,
  context: { recruitmentId: string; title: string }
) {
  if (kind === "custom_tab") {
    return {
      id: "medical-standards",
      title: "Medical Standards",
      slug: "medical-standards",
      icon: "heart-pulse",
      order: 9,
      visible: true,
      enabled: true,
      sections: [
        {
          id: "vision-standards",
          title: "Visual Acuity & Physical Criteria",
          order: 1,
          visible: true,
          components: [
            {
              type: "notice",
              title: "Illustrative Medical Standards Template",
              message: "Replace with official medical classification rules from the recruitment notification.",
              severity: "info",
              visible: true,
            },
          ],
        },
      ],
    };
  }

  if (kind === "vacancy_section") {
    return {
      id: "vacancy-distribution",
      title: "Vacancy Distribution",
      order: 1,
      visible: true,
      components: [
        {
          type: "table",
          title: "Post-wise Distribution",
          columns: [
            { key: "post", label: "Post Name", align: "left", format: "text" },
            { key: "department", label: "Department", align: "left", format: "text" },
            { key: "vacancies", label: "Vacancies", align: "right", format: "number" },
          ],
          rows: [{ post: "Sample Post", department: "Sample Dept", vacancies: 100 }],
          visible: true,
        },
      ],
    };
  }

  return {
    schemaVersion: "1.0.0",
    profile: {
      recruitmentId: context.recruitmentId,
      title: context.title,
      description: "Schema-generated DRPE recruitment profile template.",
      status: "DRAFT",
    },
    layout: {
      tabs: [
        {
          id: "overview",
          title: "Overview",
          slug: "overview",
          icon: "file-text",
          order: 1,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "overview-summary",
              title: "Key Highlights",
              order: 1,
              visible: true,
              components: [
                {
                  type: "hero",
                  title: context.title,
                  subtitle: "Configured via Dynamic Recruitment Profile Engine.",
                  visible: true,
                },
              ],
            },
          ],
        },
      ],
    },
    data: {},
    sources: [],
    metadata: { importMode: "CREATE", createdAt: null, updatedAt: null },
  };
}
