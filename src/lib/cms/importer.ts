import { CmsRecruitmentDocument, CmsSchemaVersion, PublishingWorkflowState } from "@/lib/cms/schema";
import {
  EligibilityRule,
  OfficialSource,
  Recruitment,
  RecruitmentCutoff,
  RecruitmentDate,
  RecruitmentPost,
  RecruitmentStage,
  RecruitmentVacancy,
} from "@/types/examprofile";

export type CmsImportMode =
  | "CREATE"
  | "UPDATE"
  | "PARTIAL_UPDATE"
  | "REPLACE_SELECTED_SECTION"
  | "CLONE"
  | "CLONE_AND_IMPORT";

export type CmsSectionKey =
  | "recruitment"
  | "posts"
  | "vacancies"
  | "salary"
  | "eligibility"
  | "selection_process"
  | "important_dates"
  | "cutoffs"
  | "official_sources";

export interface CmsImportHistoryRecord {
  id: string;
  fileName: string;
  examinationId: string;
  recruitmentCycleId: string;
  adminUser: string;
  mode: CmsImportMode;
  schemaVersion: CmsSchemaVersion;
  timestamp: string;
  workflowState: PublishingWorkflowState;
  changedSections: CmsSectionKey[];
  summary: {
    totalRecords: number;
    newRecords: number;
    updatedRecords: number;
    unchangedRecords: number;
    duplicateRecords: number;
    invalidRecords: number;
  };
  previousRecruitmentSnapshot: Recruitment | null;
  previousPostsSnapshot: RecruitmentPost[];
  rolledBackAt?: string | null;
}

export function mapCmsDocumentToEntities(doc: CmsRecruitmentDocument): {
  recruitment: Recruitment;
  posts: RecruitmentPost[];
} {
  const recMeta = doc.recruitment;
  const cycleId = doc.recruitment_cycle_id;
  const slug = recMeta?.slug ?? cycleId;

  const posts: RecruitmentPost[] = (doc.posts ?? []).map((p) => {
    const postId = `${cycleId}--${p.post_slug}`;
    return {
      id: postId,
      slug: p.post_slug,
      recruitmentId: cycleId,
      postName: p.post_name,
      department: p.department,
      ministry: p.ministry ?? recMeta?.department ?? "Government Ministry",
      postingLocations: p.posting_locations ?? recMeta?.state ?? "All India",
      responsibilities: p.responsibilities ?? `Duties for ${p.post_name}.`,
      promotionHierarchy: p.promotion_hierarchy ?? [p.post_name],
      salary: {
        payLevel: p.salary?.pay_level ?? "Level 6",
        basicPay: p.salary?.basic_pay ?? 35400,
        allowances: p.salary?.allowances ?? "DA, HRA, TA",
        deductions: p.salary?.deductions ?? "NPS, CGHS",
        grossSalaryEstimate: p.salary?.gross_estimate ?? 0,
        inHandSalaryEstimate: p.salary?.in_hand_estimate ?? 0,
        isEstimate: p.salary?.is_estimate ?? true,
        source: recMeta?.advt_number ?? cycleId,
        verificationStatus: recMeta?.verification_status ?? "UNVERIFIED",
      },
      vacancy: {
        ur: p.vacancies?.ur ?? null,
        obc: p.vacancies?.obc ?? null,
        ews: p.vacancies?.ews ?? null,
        sc: p.vacancies?.sc ?? null,
        st: p.vacancies?.st ?? null,
        pwbd: p.vacancies?.pwbd ?? null,
        total: p.vacancies?.total ?? null,
        source: recMeta?.advt_number ?? cycleId,
        verificationStatus: recMeta?.verification_status ?? "UNVERIFIED",
      },
      eligibility: {
        version: `${recMeta?.year ?? 2026}.${doc.schema_version}`,
        minAge: p.eligibility?.min_age ?? 18,
        maxAge: p.eligibility?.max_age ?? 30,
        ageReferenceDate: p.eligibility?.age_reference_date ?? `${recMeta?.year ?? 2026}-08-01`,
        qualification: p.eligibility?.required_education ?? "GRADUATE",
        requiredEducation: p.eligibility?.required_education ?? "GRADUATE",
        physicalStandards: p.eligibility?.physical_standards ?? undefined,
        postSpecificNotes: p.eligibility?.notes ?? [],
        source: recMeta?.advt_number ?? cycleId,
        verificationStatus: recMeta?.verification_status ?? "UNVERIFIED",
      },
    };
  });

  const vacancies: RecruitmentVacancy[] = (doc.posts ?? []).map((p) => ({
    id: `${cycleId}-vac-${p.post_slug}`,
    postName: p.post_name,
    department: p.department,
    payLevel: p.salary?.pay_level ?? "Level 6",
    ur: p.vacancies?.ur ?? 0,
    obc: p.vacancies?.obc ?? 0,
    sc: p.vacancies?.sc ?? 0,
    st: p.vacancies?.st ?? 0,
    ews: p.vacancies?.ews ?? 0,
    pwbd: p.vacancies?.pwbd ?? 0,
    total: p.vacancies?.total ?? 0,
  }));

  const firstPostElig = doc.posts?.[0]?.eligibility;
  const eligibilityRules: EligibilityRule[] = firstPostElig
    ? [
        {
          id: `${cycleId}-rule-1`,
          version: `${recMeta?.year ?? 2026}.${doc.schema_version}`,
          minAge: firstPostElig.min_age,
          maxAge: firstPostElig.max_age,
          ageReferenceDate: firstPostElig.age_reference_date,
          relaxationObc: 3,
          relaxationScSt: 5,
          relaxationPwbd: 10,
          requiredEducation: firstPostElig.required_education,
          qualificationDeadline:
            firstPostElig.qualification_deadline ?? recMeta?.application_end ?? "2026-12-31",
          nationalityRequired: "Indian",
          domicileState: firstPostElig.domicile_state ?? undefined,
          genderRequired: firstPostElig.gender_required ?? "Any",
          physicalStandards: firstPostElig.physical_standards ?? undefined,
          customConditions: firstPostElig.notes ?? [],
          sourceReference: recMeta?.advt_number ?? cycleId,
        },
      ]
    : [];

  const stages: RecruitmentStage[] = (doc.selection_process ?? []).map((s) => ({
    id: `${cycleId}-${s.stage_id}`,
    order: s.order,
    name: s.name,
    mode: s.mode,
    duration: s.duration,
    totalMarks: s.total_marks,
    negativeMark: s.negative_mark ?? undefined,
    description: s.description ?? "",
  }));

  const dates: RecruitmentDate[] = (doc.important_dates ?? []).map((d) => ({
    id: `${cycleId}-${d.date_id}`,
    label: d.label,
    eventType: d.event_type,
    date: d.date,
    isTentative: d.is_tentative,
  }));

  const cutoffs: RecruitmentCutoff[] = (doc.cutoffs ?? [])
    .filter((c) => c.marks !== null)
    .map((c) => ({
      id: `${cycleId}-${c.cutoff_id}`,
      year: c.year,
      stage: c.stage,
      postName: c.post_slug ?? undefined,
      category: c.category,
      marks: c.marks as number,
      maxMarks: c.max_marks,
      isDemoData: recMeta?.verification_status !== "VERIFIED",
    }));

  const sources: OfficialSource[] = (doc.official_sources ?? []).map((s) => ({
    id: `${cycleId}-${s.source_id}`,
    title: s.title,
    sourceType: s.source_type,
    url: s.url,
    publicationDate: s.publication_date,
    lastVerifiedDate: new Date().toISOString().slice(0, 10),
    status: s.verification_status,
  }));

  const primarySalary = doc.posts?.[0]?.salary;
  const computedTotal =
    recMeta?.total_vacancies ??
    vacancies.reduce((sum, v) => sum + v.total, 0);

  const recruitment: Recruitment = {
    id: cycleId,
    slug,
    title: recMeta?.title ?? cycleId,
    year: recMeta?.year ?? 2026,
    advtNumber: recMeta?.advt_number ?? `CMS/${cycleId}`,
    examinationId: doc.examination_id,
    organizationId: recMeta?.organization_id ?? "org-ssc",
    category: recMeta?.category ?? "SSC",
    department: recMeta?.department ?? "Government Department",
    state: recMeta?.state ?? "All India",
    status: recMeta?.status ?? "UPCOMING",
    totalVacancies: computedTotal,
    payLevel: primarySalary?.pay_level ?? "Level 6",
    basicPay: primarySalary?.basic_pay ?? 35400,
    estimatedGross: primarySalary?.gross_estimate ?? 60000,
    estimatedInHand: primarySalary?.in_hand_estimate ?? 52000,
    applicationFeeGen: recMeta?.application_fee_gen ?? 100,
    applicationFeeRes: recMeta?.application_fee_res ?? 0,
    notificationDate: recMeta?.notification_date ?? recMeta?.application_start ?? "2026-12-01",
    applicationStart: recMeta?.application_start ?? "2026-12-01",
    applicationEnd: recMeta?.application_end ?? "2026-12-31",
    examDateText: recMeta?.exam_date_text ?? "TBA",
    summary: recMeta?.summary ?? "Imported via Recruitment Studio JSON CMS.",
    isDemoData: recMeta?.verification_status !== "VERIFIED",
    verificationStatus: recMeta?.verification_status ?? "UNVERIFIED",
    vacancies,
    eligibilityRules,
    stages,
    dates,
    cutoffs,
    sources,
  };

  return { recruitment, posts };
}

export function executeCmsImport(params: {
  doc: CmsRecruitmentDocument;
  mode: CmsImportMode;
  selectedSections: CmsSectionKey[];
  existingRecruitments: Recruitment[];
  existingPosts: RecruitmentPost[];
  fileName: string;
  adminUser: string;
}): {
  recruitment: Recruitment;
  posts: RecruitmentPost[];
  importRecord: CmsImportHistoryRecord;
} {
  const { doc, mode, selectedSections, existingRecruitments, existingPosts } = params;
  const mapped = mapCmsDocumentToEntities(doc);
  const existingRec = existingRecruitments.find(
    (r) => r.id === doc.recruitment_cycle_id || r.slug === doc.recruitment_cycle_id
  );
  const existingCyclePosts = existingPosts.filter(
    (p) => p.recruitmentId === doc.recruitment_cycle_id
  );

  let finalRecruitment = mapped.recruitment;
  let finalPosts = mapped.posts;

  if (
    (mode === "PARTIAL_UPDATE" || mode === "REPLACE_SELECTED_SECTION") &&
    existingRec
  ) {
    const sections = new Set(selectedSections);
    finalRecruitment = {
      ...existingRec,
      ...(sections.has("recruitment")
        ? {
            title: mapped.recruitment.title,
            advtNumber: mapped.recruitment.advtNumber,
            status: mapped.recruitment.status,
            summary: mapped.recruitment.summary,
          }
        : {}),
      ...(sections.has("vacancies")
        ? {
            vacancies: mapped.recruitment.vacancies,
            totalVacancies: mapped.recruitment.totalVacancies,
          }
        : {}),
      ...(sections.has("eligibility")
        ? { eligibilityRules: mapped.recruitment.eligibilityRules }
        : {}),
      ...(sections.has("selection_process") ? { stages: mapped.recruitment.stages } : {}),
      ...(sections.has("important_dates")
        ? {
            dates: mapped.recruitment.dates,
            applicationStart: mapped.recruitment.applicationStart,
            applicationEnd: mapped.recruitment.applicationEnd,
          }
        : {}),
      ...(sections.has("cutoffs") ? { cutoffs: mapped.recruitment.cutoffs } : {}),
      ...(sections.has("official_sources") ? { sources: mapped.recruitment.sources } : {}),
    };

    // Reconcile posts by stable post_slug without overwriting unselected post sections
    if (sections.has("posts")) {
      const mergedBySlug = new Map<string, RecruitmentPost>(
        existingCyclePosts.map((p) => [p.slug, p])
      );
      mapped.posts.forEach((np) => {
        mergedBySlug.set(np.slug, np);
      });
      finalPosts = Array.from(mergedBySlug.values());
    } else if (sections.has("vacancies") || sections.has("salary") || sections.has("eligibility")) {
      finalPosts = existingCyclePosts.map((ep) => {
        const incoming = mapped.posts.find((mp) => mp.slug === ep.slug);
        if (!incoming) return ep;
        return {
          ...ep,
          vacancy: sections.has("vacancies") ? incoming.vacancy : ep.vacancy,
          salary: sections.has("salary") ? incoming.salary : ep.salary,
          eligibility: sections.has("eligibility") ? incoming.eligibility : ep.eligibility,
        };
      });
    } else {
      finalPosts = existingCyclePosts;
    }
  } else if (mode === "UPDATE" && existingRec) {
    // Idempotent post reconciliation by post_slug
    const postMap = new Map<string, RecruitmentPost>();
    existingCyclePosts.forEach((p) => postMap.set(p.slug, p));
    mapped.posts.forEach((p) => postMap.set(p.slug, p));
    finalPosts = Array.from(postMap.values());
  }

  const isNew = !existingRec;
  const totalRecords = 1 + finalPosts.length;

  const importRecord: CmsImportHistoryRecord = {
    id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fileName: params.fileName,
    examinationId: doc.examination_id,
    recruitmentCycleId: doc.recruitment_cycle_id,
    adminUser: params.adminUser,
    mode,
    schemaVersion: doc.schema_version,
    timestamp: new Date().toISOString(),
    workflowState: doc.workflow_state ?? "DRAFT",
    changedSections: selectedSections,
    summary: {
      totalRecords,
      newRecords: isNew ? totalRecords : 0,
      updatedRecords: isNew ? 0 : totalRecords,
      unchangedRecords: 0,
      duplicateRecords: 0,
      invalidRecords: 0,
    },
    previousRecruitmentSnapshot: existingRec ?? null,
    previousPostsSnapshot: existingCyclePosts,
    rolledBackAt: null,
  };

  return { recruitment: finalRecruitment, posts: finalPosts, importRecord };
}

/**
 * Clones structural data from an existing recruitment cycle into a new unverified draft year.
 * Never copies old vacancies, cutoffs, application dates, or notification references as verified.
 */
export function cloneRecruitmentCycle(params: {
  source: Recruitment;
  sourcePosts: RecruitmentPost[];
  targetYear: number;
  targetCycleId: string;
  copyPosts: boolean;
  copyStages: boolean;
  copyEligibilityTemplates: boolean;
  copySalaryStructure: boolean;
}): { recruitment: Recruitment; posts: RecruitmentPost[] } {
  const { source, sourcePosts, targetYear, targetCycleId } = params;

  const clonedPosts: RecruitmentPost[] = params.copyPosts
    ? sourcePosts.map((p) => ({
        ...p,
        id: `${targetCycleId}--${p.slug}`,
        recruitmentId: targetCycleId,
        // Never copy old vacancies as verified
        vacancy: {
          ur: null,
          obc: null,
          ews: null,
          sc: null,
          st: null,
          pwbd: null,
          total: null,
          source: "CLONED_DRAFT_PENDING_NOTIFICATION",
          verificationStatus: "UNVERIFIED",
        },
        salary: params.copySalaryStructure
          ? {
              ...p.salary,
              isEstimate: true,
              source: "CLONED_DRAFT",
              verificationStatus: "UNVERIFIED",
            }
          : {
              payLevel: "TBD",
              basicPay: 0,
              allowances: "TBD",
              deductions: "TBD",
              grossSalaryEstimate: 0,
              inHandSalaryEstimate: 0,
              isEstimate: true,
              source: "PENDING",
              verificationStatus: "UNVERIFIED",
            },
        eligibility: params.copyEligibilityTemplates
          ? {
              ...p.eligibility,
              version: `${targetYear}.1-DRAFT`,
              ageReferenceDate: `${targetYear}-08-01`,
              source: "CLONED_DRAFT_REQUIRES_REVIEW",
              verificationStatus: "UNVERIFIED",
            }
          : {
              version: `${targetYear}.1-DRAFT`,
              minAge: 18,
              maxAge: 30,
              ageReferenceDate: `${targetYear}-08-01`,
              qualification: "Pending Review",
              requiredEducation: "GRADUATE",
              postSpecificNotes: [],
              source: "PENDING",
              verificationStatus: "UNVERIFIED",
            },
      }))
    : [];

  const clonedRecruitment: Recruitment = {
    ...source,
    id: targetCycleId,
    slug: targetCycleId,
    title: `${source.title.replace(/\b20\d{2}\b/, String(targetYear))} (Draft Clone)`,
    year: targetYear,
    advtNumber: `DRAFT/CLONE/${targetYear}`,
    status: "UPCOMING",
    totalVacancies: 0,
    notificationDate: `${targetYear}-01-01`,
    applicationStart: `${targetYear}-01-15`,
    applicationEnd: `${targetYear}-02-15`,
    examDateText: "Pending Official Notification",
    isDemoData: true,
    verificationStatus: "UNVERIFIED",
    vacancies: [],
    cutoffs: [],
    dates: [],
    sources: [],
    stages: params.copyStages
      ? source.stages.map((s) => ({ ...s, id: `${targetCycleId}-${s.order}` }))
      : [],
    eligibilityRules: params.copyEligibilityTemplates
      ? source.eligibilityRules.map((r) => ({
          ...r,
          id: `${targetCycleId}-rule-1`,
          version: `${targetYear}.1-DRAFT`,
          ageReferenceDate: `${targetYear}-08-01`,
          sourceReference: "CLONED_DRAFT_REQUIRES_REVIEW",
        }))
      : [],
  };

  return { recruitment: clonedRecruitment, posts: clonedPosts };
}

export interface YearComparisonReport {
  cycleATitle: string;
  cycleBTitle: string;
  vacancyDelta: number;
  addedPosts: string[];
  removedPosts: string[];
  salaryChanges: Array<{ postName: string; oldPay: string; newPay: string }>;
  eligibilityChanged: boolean;
  stagesChanged: boolean;
}

export function compareRecruitmentYears(
  cycleA: Recruitment,
  postsA: RecruitmentPost[],
  cycleB: Recruitment,
  postsB: RecruitmentPost[]
): YearComparisonReport {
  const slugsA = new Set(postsA.map((p) => p.slug));
  const slugsB = new Set(postsB.map((p) => p.slug));

  const addedPosts = postsB.filter((p) => !slugsA.has(p.slug)).map((p) => p.postName);
  const removedPosts = postsA.filter((p) => !slugsB.has(p.slug)).map((p) => p.postName);

  const salaryChanges: Array<{ postName: string; oldPay: string; newPay: string }> = [];
  postsB.forEach((pb) => {
    const pa = postsA.find((x) => x.slug === pb.slug);
    if (pa && (pa.salary.payLevel !== pb.salary.payLevel || pa.salary.basicPay !== pb.salary.basicPay)) {
      salaryChanges.push({
        postName: pb.postName,
        oldPay: `${pa.salary.payLevel} (₹${pa.salary.basicPay})`,
        newPay: `${pb.salary.payLevel} (₹${pb.salary.basicPay})`,
      });
    }
  });

  const eligA = JSON.stringify(cycleA.eligibilityRules[0] ?? {});
  const eligB = JSON.stringify(cycleB.eligibilityRules[0] ?? {});

  return {
    cycleATitle: cycleA.title,
    cycleBTitle: cycleB.title,
    vacancyDelta: cycleB.totalVacancies - cycleA.totalVacancies,
    addedPosts,
    removedPosts,
    salaryChanges,
    eligibilityChanged: eligA !== eligB,
    stagesChanged: cycleA.stages.length !== cycleB.stages.length,
  };
}

/**
 * Validates that an uploaded JSON document matches the admin's selected
 * Organisation -> Examination -> Recruitment Cycle context before importing.
 */
export function validateTargetContext(params: {
  doc: CmsRecruitmentDocument;
  targetOrganizationId: string;
  targetExaminationId: string;
  targetCycleId: string;
  mode: CmsImportMode;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (params.doc.examination_id !== params.targetExaminationId) {
    errors.push(
      `Examination mismatch: JSON declares "${params.doc.examination_id}", expected "${params.targetExaminationId}".`
    );
  }
  if (
    params.doc.recruitment?.organization_id &&
    params.doc.recruitment.organization_id !== params.targetOrganizationId
  ) {
    errors.push(
      `Organisation mismatch: JSON declares "${params.doc.recruitment.organization_id}", expected "${params.targetOrganizationId}".`
    );
  }
  if (
    params.mode !== "CREATE" &&
    params.mode !== "CLONE" &&
    params.mode !== "CLONE_AND_IMPORT" &&
    params.doc.recruitment_cycle_id !== params.targetCycleId
  ) {
    errors.push(
      `Recruitment cycle mismatch: JSON declares "${params.doc.recruitment_cycle_id}", expected "${params.targetCycleId}".`
    );
  }
  return { valid: errors.length === 0, errors };
}
