import {
  DocumentReadinessStatus,
  UserDefenceProfileRecord,
  UserEducationRecord,
  UserLanguageSkillRecord,
  UserPhysicalProfileRecord,
  UserQualificationRecord,
  UserWorkExperienceRecord,
} from "@/types/examprofile";

export type SectionCompletenessStatus =
  | "COMPLETED"
  | "INCOMPLETE"
  | "NOT_APPLICABLE"
  | "NOT_PROVIDED"
  | "AWAITING_VERIFICATION";

export interface ProfileSectionCompleteness {
  id: string;
  label: string;
  stepNumber: number;
  status: SectionCompletenessStatus;
  percentage: number;
  applicable: boolean;
  missingFields: string[];
  summary: string;
}

export interface ProfileCompletenessReport {
  percentage: number;
  completedSections: number;
  applicableSections: number;
  missingFields: string[];
  missingFieldDetails: Array<{
    field: string;
    label: string;
    section: string;
    stepId: string;
    href: string;
  }>;
  sections: ProfileSectionCompleteness[];
}

export interface CompletenessInput {
  fullName?: string | null;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  nationality?: string | null;
  category?: string | null;
  domicileState?: string | null;
  mobileNumber?: string | null;
  fatherName?: string | null;
  permanentState?: string | null;
  isPwbd?: boolean;
  pwbdType?: string | null;
  pwbdPercentage?: number | null;
  isEws?: boolean;
  ewsCertificateValidYear?: number | null;
  obcNonCreamyLayer?: boolean;
  casteCertificateIssueYear?: number | null;
  isExServiceman?: boolean;
  isCentralGovtEmployee?: boolean;
  isStateGovtEmployee?: boolean;
  govtEmployeeYears?: number | null;
  highestQualification?: string | null;
  degree?: string | null;
  university?: string | null;
  educationStatus?: string | null;
  passingYear?: number | null;
  qualificationCompletionDate?: string | Date | null;
  additionalQualifications?: string[];
  typingEnglishWpm?: number | null;
  typingHindiWpm?: number | null;
  hasCccCertificate?: boolean;
  qualifiedExams?: string[];
  totalExperienceMonths?: number;
  preferredExams?: string[];
  preferredStates?: string[];
  preferredPosts?: string[];
  targetExamYear?: number | null;
  documentReadiness?: Record<string, DocumentReadinessStatus> | null;
  educations?: UserEducationRecord[];
  qualifications?: UserQualificationRecord[];
  workExperiences?: UserWorkExperienceRecord[];
  languageSkills?: UserLanguageSkillRecord[];
  physicalProfile?: UserPhysicalProfileRecord | null;
  defenceProfile?: UserDefenceProfileRecord | null;
}

function hasText(v: string | null | undefined): boolean {
  return typeof v === "string" && v.trim().length > 0;
}

export function computeMasterProfileCompleteness(
  input: CompletenessInput
): ProfileCompletenessReport {
  const missingFieldDetails: ProfileCompletenessReport["missingFieldDetails"] = [];
  const sections: ProfileSectionCompleteness[] = [];

  const addMissing = (field: string, label: string, section: string, stepId: string) => {
    missingFieldDetails.push({
      field,
      label,
      section,
      stepId,
      href: `/profile?step=${stepId}`,
    });
  };

  // 1. Identity & Contact
  const idMissing: string[] = [];
  if (!hasText(input.fullName)) {
    idMissing.push("Full Name");
    addMissing("fullName", "Full Name", "Identity & Contact", "identity");
  }
  if (!input.dateOfBirth) {
    idMissing.push("Date of Birth");
    addMissing("dateOfBirth", "Date of Birth", "Identity & Contact", "identity");
  }
  if (!hasText(input.gender)) {
    idMissing.push("Gender");
    addMissing("gender", "Gender", "Identity & Contact", "identity");
  }
  if (!hasText(input.nationality)) {
    idMissing.push("Nationality");
    addMissing("nationality", "Nationality", "Identity & Contact", "identity");
  }
  if (!hasText(input.domicileState)) {
    idMissing.push("Domicile State");
    addMissing("domicileState", "Domicile State", "Identity & Contact", "identity");
  }
  const idTotal = 5;
  const idPct = Math.round(((idTotal - idMissing.length) / idTotal) * 100);
  sections.push({
    id: "identity",
    label: "Identity & Contact",
    stepNumber: 1,
    status: idMissing.length === 0 ? "COMPLETED" : "INCOMPLETE",
    percentage: idPct,
    applicable: true,
    missingFields: idMissing,
    summary:
      idMissing.length === 0
        ? "Core identity, DOB, gender & domicile verified."
        : `${idMissing.length} required identity field(s) missing.`,
  });

  // 2. Reservation & Category
  const resMissing: string[] = [];
  let resStatus: SectionCompletenessStatus = "COMPLETED";
  if (!hasText(input.category)) {
    resMissing.push("Social Category");
    addMissing("category", "Social Category", "Reservation & Category", "reservation");
    resStatus = "INCOMPLETE";
  } else {
    if (input.category === "OBC" && input.obcNonCreamyLayer && !input.casteCertificateIssueYear) {
      resMissing.push("OBC-NCL Certificate Issue Year");
      resStatus = "AWAITING_VERIFICATION";
    }
    if (input.category === "EWS" && !input.ewsCertificateValidYear) {
      resMissing.push("EWS Certificate Valid Year");
      resStatus = "AWAITING_VERIFICATION";
    }
    if (input.isPwbd && (!input.pwbdType || !input.pwbdPercentage)) {
      resMissing.push("PwBD Type & Disability %");
      resStatus = "INCOMPLETE";
    }
  }
  const resPct =
    resStatus === "COMPLETED" ? 100 : resStatus === "AWAITING_VERIFICATION" ? 75 : 50;
  sections.push({
    id: "reservation",
    label: "Reservation & Quotas",
    stepNumber: 2,
    status: resStatus,
    percentage: resPct,
    applicable: true,
    missingFields: resMissing,
    summary:
      resMissing.length === 0
        ? `Category ${input.category ?? "UR"} configured.`
        : resMissing.join(", "),
  });

  // 3. Education History
  const eduMissing: string[] = [];
  const hasNormalizedEdu = (input.educations?.length ?? 0) > 0;
  if (!hasText(input.highestQualification) && !hasNormalizedEdu) {
    eduMissing.push("Highest Qualification");
    addMissing("highestQualification", "Highest Qualification", "Education History", "education");
  }
  if (!hasText(input.degree) && !hasNormalizedEdu) {
    eduMissing.push("Degree / Stream");
    addMissing("degree", "Degree / Stream", "Education History", "education");
  }
  if (!hasText(input.university) && !hasNormalizedEdu) {
    eduMissing.push("Board / University");
    addMissing("university", "Board / University", "Education History", "education");
  }
  if (!input.qualificationCompletionDate && input.educationStatus !== "PURSUING" && !hasNormalizedEdu) {
    eduMissing.push("Completion Date / Pursuing Status");
    addMissing(
      "qualificationCompletionDate",
      "Completion Date",
      "Education History",
      "education"
    );
  }
  const eduTotal = 4;
  const eduPct = hasNormalizedEdu
    ? 100
    : Math.round(((eduTotal - eduMissing.length) / eduTotal) * 100);
  sections.push({
    id: "education",
    label: "Education History",
    stepNumber: 3,
    status: eduPct === 100 ? "COMPLETED" : "INCOMPLETE",
    percentage: eduPct,
    applicable: true,
    missingFields: eduMissing,
    summary: hasNormalizedEdu
      ? `${input.educations!.length} qualification record(s) saved.`
      : eduMissing.length === 0
      ? `${input.highestQualification} profile saved.`
      : `${eduMissing.length} education field(s) missing.`,
  });

  // 4. Additional Qualifications & Technical Skills
  const hasSkills =
    (input.qualifications?.length ?? 0) > 0 ||
    (input.additionalQualifications?.length ?? 0) > 0 ||
    (input.qualifiedExams?.length ?? 0) > 0 ||
    Boolean(input.typingEnglishWpm) ||
    Boolean(input.typingHindiWpm) ||
    Boolean(input.hasCccCertificate);
  sections.push({
    id: "skills",
    label: "Skills & Certifications",
    stepNumber: 4,
    status: hasSkills ? "COMPLETED" : "NOT_PROVIDED",
    percentage: hasSkills ? 100 : 0,
    applicable: false, // Optional unless a recruitment requires typing/CCC/CTET/GATE
    missingFields: [],
    summary: hasSkills
      ? "Technical skills / certifications recorded."
      : "Optional — add typing speed, CCC, CTET, GATE, or diplomas if applicable.",
  });

  // 5. Experience & Service History
  const hasExp =
    (input.workExperiences?.length ?? 0) > 0 ||
    (input.totalExperienceMonths ?? 0) > 0 ||
    Boolean(input.isCentralGovtEmployee) ||
    Boolean(input.isStateGovtEmployee);
  sections.push({
    id: "experience",
    label: "Work Experience",
    stepNumber: 5,
    status: hasExp ? "COMPLETED" : "NOT_APPLICABLE",
    percentage: hasExp ? 100 : 100,
    applicable: hasExp,
    missingFields: [],
    summary: hasExp
      ? `${input.workExperiences?.length ?? 1} experience / service entry recorded.`
      : "Not applicable (fresher / no prior service claimed).",
  });

  // 6. Physical Standards (applicable if Defence/Police target or measurements entered)
  const targetsPhysical = (input.preferredExams ?? []).some((e) =>
    ["DEFENCE", "POLICE"].includes(e.toUpperCase())
  );
  const phys = input.physicalProfile;
  const hasPhysValues = Boolean(phys?.heightCm || phys?.weightKg || phys?.visionLeft);
  const physApplicable = targetsPhysical || hasPhysValues;
  const physMissing: string[] = [];
  if (physApplicable) {
    if (!phys?.heightCm) physMissing.push("Height (cm)");
    if (!phys?.weightKg) physMissing.push("Weight (kg)");
  }
  sections.push({
    id: "physical",
    label: "Physical Standards",
    stepNumber: 6,
    status: !physApplicable
      ? "NOT_APPLICABLE"
      : physMissing.length === 0
      ? "COMPLETED"
      : "INCOMPLETE",
    percentage: !physApplicable
      ? 100
      : Math.round(((2 - physMissing.length) / 2) * 100),
    applicable: physApplicable,
    missingFields: physMissing,
    summary: !physApplicable
      ? "Not applicable unless applying to Defence / Police posts."
      : physMissing.length === 0
      ? `Height ${phys?.heightCm} cm, Weight ${phys?.weightKg} kg recorded.`
      : `Missing: ${physMissing.join(", ")}`,
  });

  // 7. Defence / Ex-Serviceman / NCC
  const def = input.defenceProfile;
  const defApplicable = Boolean(
    input.isExServiceman || def?.hasNccCertificate || def?.serviceBranch
  );
  const defMissing: string[] = [];
  if (input.isExServiceman) {
    if (!def?.serviceBranch) defMissing.push("Service Branch");
    if (!def?.serviceYears && def?.serviceYears !== 0) defMissing.push("Service Years");
  }
  sections.push({
    id: "defence",
    label: "Defence & NCC",
    stepNumber: 7,
    status: !defApplicable
      ? "NOT_APPLICABLE"
      : defMissing.length === 0
      ? "COMPLETED"
      : "INCOMPLETE",
    percentage: !defApplicable ? 100 : defMissing.length === 0 ? 100 : 50,
    applicable: defApplicable,
    missingFields: defMissing,
    summary: !defApplicable
      ? "Not applicable (non-ESM / no NCC claimed)."
      : defMissing.length === 0
      ? "Defence / NCC details complete."
      : `Missing: ${defMissing.join(", ")}`,
  });

  // 8. Languages & Regional Eligibility
  const hasLangs = (input.languageSkills?.length ?? 0) > 0;
  sections.push({
    id: "languages",
    label: "Languages",
    stepNumber: 8,
    status: hasLangs ? "COMPLETED" : "NOT_PROVIDED",
    percentage: hasLangs ? 100 : 0,
    applicable: false,
    missingFields: [],
    summary: hasLangs
      ? `${input.languageSkills!.length} language(s) recorded.`
      : "Optional — add regional languages for State PSC / Banking local language checks.",
  });

  // 9. Exam Preferences & Target Goals
  const prefMissing: string[] = [];
  if ((input.preferredExams?.length ?? 0) === 0) {
    prefMissing.push("Target Exam Categories");
    addMissing("preferredExams", "Target Exam Categories", "Exam Preferences", "preferences");
  }
  const prefPct = prefMissing.length === 0 ? 100 : 0;
  sections.push({
    id: "preferences",
    label: "Exam Preferences",
    stepNumber: 9,
    status: prefPct === 100 ? "COMPLETED" : "INCOMPLETE",
    percentage: prefPct,
    applicable: true,
    missingFields: prefMissing,
    summary:
      prefMissing.length === 0
        ? `${input.preferredExams!.length} target exam category(ies) selected.`
        : "Select target exam categories for personalized alerts.",
  });

  // 10. Document Readiness Checklist
  const docMap = input.documentReadiness ?? {};
  const docEntries = Object.entries(docMap);
  const expiredOrMissing = docEntries.filter(
    ([, status]) => status === "EXPIRED" || status === "MISSING"
  );
  const docStatus: SectionCompletenessStatus =
    docEntries.length === 0
      ? "NOT_PROVIDED"
      : expiredOrMissing.length === 0
      ? "COMPLETED"
      : "AWAITING_VERIFICATION";
  sections.push({
    id: "documents",
    label: "Document Readiness",
    stepNumber: 10,
    status: docStatus,
    percentage:
      docEntries.length === 0
        ? 0
        : Math.round(
            ((docEntries.length - expiredOrMissing.length) / docEntries.length) * 100
          ),
    applicable: false,
    missingFields: expiredOrMissing.map(([k]) => k),
    summary:
      docEntries.length === 0
        ? "Track certificate readiness (Photo, ID, Caste/EWS/Domicile)."
        : expiredOrMissing.length === 0
        ? "All tracked documents marked available."
        : `${expiredOrMissing.length} document(s) missing or expired.`,
  });

  const applicableList = sections.filter((s) => s.applicable);
  const completedSections = applicableList.filter((s) => s.status === "COMPLETED").length;
  const percentage =
    applicableList.length === 0
      ? 0
      : Math.round(
          applicableList.reduce((acc, s) => acc + s.percentage, 0) / applicableList.length
        );

  return {
    percentage,
    completedSections,
    applicableSections: applicableList.length,
    missingFields: missingFieldDetails.map((d) => d.label),
    missingFieldDetails,
    sections,
  };
}
