import {
  EducationLevel,
  EligibilityClassification,
  EligibilityEvaluationResult,
  EligibilityOutcome,
  EligibilityRule,
  MissingProfileFieldHint,
  Recruitment,
  RuleEvaluationItem,
  SocialCategory,
  UserProfile,
} from "@/types/examprofile";

const EDUCATION_RANK: Record<EducationLevel, number> = {
  TENTH: 1,
  TWELFTH: 2,
  DIPLOMA: 3,
  GRADUATE: 4,
  POST_GRADUATE: 5,
  PHD: 6,
};

export const EDUCATION_LABELS: Record<EducationLevel, string> = {
  TENTH: "10th / Matriculation",
  TWELFTH: "12th / Higher Secondary",
  DIPLOMA: "Diploma / ITI",
  GRADUATE: "Graduate (Bachelor's)",
  POST_GRADUATE: "Post Graduate (Master's)",
  PHD: "Doctorate (PhD)",
};

/**
 * Computes completed years of age on a specific reference date (YYYY-MM-DD).
 */
export function calculateAgeOnDate(dobIso: string, referenceDateIso: string): number | null {
  if (!dobIso || !referenceDateIso) return null;
  const dobParts = dobIso.split("-").map(Number);
  const refParts = referenceDateIso.split("-").map(Number);
  if (dobParts.length !== 3 || refParts.length !== 3) return null;

  const [dobY, dobM, dobD] = dobParts;
  const [refY, refM, refD] = refParts;
  if ([dobY, dobM, dobD, refY, refM, refD].some((n) => Number.isNaN(n))) return null;

  let age = refY - dobY;
  if (refM < dobM || (refM === dobM && refD < dobD)) {
    age -= 1;
  }
  return age;
}

export function getCategoryRelaxationYears(
  category: SocialCategory,
  isPwbd: boolean,
  rule: EligibilityRule
): { years: number; label: string } {
  let categoryYears = 0;
  let categoryLabel = "No category relaxation (UR/EWS)";

  if (category === "OBC") {
    categoryYears = rule.relaxationObc;
    categoryLabel = `+${rule.relaxationObc} yrs (OBC)`;
  } else if (category === "SC" || category === "ST") {
    categoryYears = rule.relaxationScSt;
    categoryLabel = `+${rule.relaxationScSt} yrs (${category})`;
  }

  if (isPwbd) {
    const pwbdYears = rule.relaxationPwbd;
    // Standard demo rule: PwBD relaxation adds 10 yrs (or stacks with SC/ST/OBC up to rule limit; here we add category + pwbd if applicable, capped reasonably)
    const total = categoryYears + pwbdYears;
    return {
      years: total,
      label: categoryYears > 0 ? `${categoryLabel} + ${pwbdYears} yrs (PwBD)` : `+${pwbdYears} yrs (PwBD)`,
    };
  }

  return { years: categoryYears, label: categoryLabel };
}

export function evaluateEligibility(
  profile: UserProfile,
  recruitment: Recruitment,
  ruleIndex = 0
): EligibilityEvaluationResult {
  const rule = recruitment.eligibilityRules[ruleIndex] ?? recruitment.eligibilityRules[0];
  if (!rule) {
    return {
      recruitmentId: recruitment.id,
      recruitmentTitle: recruitment.title,
      ruleVersion: "N/A",
      overallStatus: "INSUFFICIENT_INFORMATION",
      computedAgeOnRefDate: null,
      effectiveMaxAge: 0,
      items: [
        {
          ruleName: "Rule Availability",
          userValue: "N/A",
          requiredCondition: "Structured eligibility rule",
          status: "INSUFFICIENT_INFORMATION",
          reason: "No eligibility rule configured for this recruitment.",
          sourceReference: "System",
        },
      ],
    };
  }

  const items: RuleEvaluationItem[] = [];
  const missingFields: MissingProfileFieldHint[] = [];

  // Central vs State category relaxation: State exams restrict category relaxation to domicile holders
  const isStateExam =
    recruitment.category === "BIHAR_STATE" ||
    recruitment.category === "OTHER_STATE_PSC" ||
    recruitment.category === "BPSC";
  const effectiveCategoryForRelaxation: SocialCategory =
    isStateExam &&
    rule.domicileState &&
    profile.domicileState &&
    profile.domicileState.trim().toLowerCase() !== rule.domicileState.trim().toLowerCase()
      ? "UR"
      : profile.category;

  const { years: baseRelaxationYears, label: baseRelaxationLabel } = getCategoryRelaxationYears(
    effectiveCategoryForRelaxation,
    profile.isPwbd,
    rule
  );

  // Ex-Serviceman relaxation (typically service years + 3 yrs for Group B/C central posts)
  const esmServiceYears = profile.defenceProfile?.serviceYears ?? 0;
  const esmExtraYears = profile.isExServiceman ? Math.min(15, esmServiceYears + 3) : 0;
  const relaxationYears = Math.max(baseRelaxationYears, baseRelaxationYears + (esmExtraYears > 0 ? 3 : 0));
  const relaxationLabel =
    effectiveCategoryForRelaxation !== profile.category
      ? `Treated as UR (Outside ${rule.domicileState} domicile)`
      : profile.isExServiceman
      ? `${baseRelaxationLabel} + ESM`
      : baseRelaxationLabel;

  const effectiveMaxAge = rule.maxAge + relaxationYears;

  // 1. Age Rule
  const ageOnRef = calculateAgeOnDate(profile.dateOfBirth, rule.ageReferenceDate);
  if (ageOnRef === null) {
    missingFields.push({
      field: "dateOfBirth",
      label: "Date of Birth",
      section: "Identity & Contact",
      stepId: "identity",
      href: "/profile?step=identity",
    });
    items.push({
      ruleName: "Age Limit",
      userValue: "Not provided",
      requiredCondition: `${rule.minAge}–${effectiveMaxAge} yrs as on ${rule.ageReferenceDate} (${relaxationLabel})`,
      status: "INSUFFICIENT_INFORMATION",
      reason: "Enter your Date of Birth to evaluate age eligibility.",
      sourceReference: rule.sourceReference,
    });
  } else if (ageOnRef < rule.minAge) {
    items.push({
      ruleName: "Age Limit",
      userValue: `${ageOnRef} yrs (on ${rule.ageReferenceDate})`,
      requiredCondition: `${rule.minAge}–${effectiveMaxAge} yrs (${relaxationLabel})`,
      status: "INELIGIBLE",
      reason: `Age ${ageOnRef} is below the minimum age of ${rule.minAge} years.`,
      sourceReference: rule.sourceReference,
    });
  } else if (ageOnRef > effectiveMaxAge) {
    items.push({
      ruleName: "Age Limit",
      userValue: `${ageOnRef} yrs (on ${rule.ageReferenceDate})`,
      requiredCondition: `${rule.minAge}–${effectiveMaxAge} yrs (${relaxationLabel})`,
      status: "INELIGIBLE",
      reason: `Age ${ageOnRef} exceeds effective upper age limit of ${effectiveMaxAge} years.`,
      sourceReference: rule.sourceReference,
    });
  } else {
    items.push({
      ruleName: "Age Limit",
      userValue: `${ageOnRef} yrs (on ${rule.ageReferenceDate})`,
      requiredCondition: `${rule.minAge}–${effectiveMaxAge} yrs (${relaxationLabel})`,
      status: "ELIGIBLE",
      reason: `Age ${ageOnRef} falls within ${rule.minAge}–${effectiveMaxAge} years.`,
      sourceReference: rule.sourceReference,
    });
  }

  // 2. Educational Qualification (consider both scalar highestQualification and normalized educations)
  const eduLevels: EducationLevel[] = [profile.highestQualification];
  for (const e of profile.educations ?? []) {
    if (e.level) eduLevels.push(e.level);
  }
  const effectiveHighestEdu = eduLevels.reduce((best, cur) =>
    EDUCATION_RANK[cur] > EDUCATION_RANK[best] ? cur : best
  );
  const userEduRank = EDUCATION_RANK[effectiveHighestEdu];
  const reqEduRank = EDUCATION_RANK[rule.requiredEducation];
  if (userEduRank < reqEduRank) {
    items.push({
      ruleName: "Educational Qualification",
      userValue: EDUCATION_LABELS[effectiveHighestEdu],
      requiredCondition: `${EDUCATION_LABELS[rule.requiredEducation]} or higher`,
      status: "INELIGIBLE",
      reason: `Requires at least ${EDUCATION_LABELS[rule.requiredEducation]}.`,
      sourceReference: rule.sourceReference,
    });
  } else {
    items.push({
      ruleName: "Educational Qualification",
      userValue: EDUCATION_LABELS[effectiveHighestEdu],
      requiredCondition: `${EDUCATION_LABELS[rule.requiredEducation]} or higher`,
      status: "ELIGIBLE",
      reason: `Meets minimum qualification (${EDUCATION_LABELS[rule.requiredEducation]}).`,
      sourceReference: rule.sourceReference,
    });
  }

  // 3. Qualification Completion Deadline (handles PURSUING / RESULT_AWAITED conditionally)
  const isPursuing =
    profile.educationStatus === "PURSUING" ||
    profile.educationStatus === "RESULT_AWAITED" ||
    Boolean(
      profile.educations?.some(
        (e) =>
          e.level === effectiveHighestEdu &&
          (e.status === "PURSUING" || e.status === "RESULT_AWAITED")
      )
    );

  if (!profile.qualificationCompletionDate && isPursuing) {
    items.push({
      ruleName: "Qualification Completion Date",
      userValue: "Pursuing / Result Awaited",
      requiredCondition: `On or before ${rule.qualificationDeadline}`,
      status: "POTENTIALLY_ELIGIBLE",
      reason: `Currently pursuing qualification; final result must be declared on or before ${rule.qualificationDeadline}.`,
      sourceReference: rule.sourceReference,
    });
  } else if (!profile.qualificationCompletionDate) {
    missingFields.push({
      field: "qualificationCompletionDate",
      label: "Qualification Completion Date",
      section: "Education History",
      stepId: "education",
      href: "/profile?step=education",
    });
    items.push({
      ruleName: "Qualification Completion Date",
      userValue: "Not provided",
      requiredCondition: `On or before ${rule.qualificationDeadline}`,
      status: "INSUFFICIENT_INFORMATION",
      reason: "Provide qualification completion date to confirm cutoff compliance.",
      sourceReference: rule.sourceReference,
    });
  } else if (profile.qualificationCompletionDate > rule.qualificationDeadline) {
    items.push({
      ruleName: "Qualification Completion Date",
      userValue: profile.qualificationCompletionDate,
      requiredCondition: `On or before ${rule.qualificationDeadline}`,
      status: isPursuing ? "POTENTIALLY_ELIGIBLE" : "INELIGIBLE",
      reason: isPursuing
        ? `Expected completion (${profile.qualificationCompletionDate}) is after ${rule.qualificationDeadline}; verify final-year appearing clause.`
        : `Completed after the cutoff date (${rule.qualificationDeadline}).`,
      sourceReference: rule.sourceReference,
    });
  } else {
    items.push({
      ruleName: "Qualification Completion Date",
      userValue: profile.qualificationCompletionDate,
      requiredCondition: `On or before ${rule.qualificationDeadline}`,
      status: "ELIGIBLE",
      reason: `Completed on or before ${rule.qualificationDeadline}.`,
      sourceReference: rule.sourceReference,
    });
  }

  // 4. Nationality
  if (!profile.nationality) {
    missingFields.push({
      field: "nationality",
      label: "Nationality",
      section: "Identity & Contact",
      stepId: "identity",
      href: "/profile?step=identity",
    });
  }
  const natMatch =
    profile.nationality.trim().toLowerCase() === rule.nationalityRequired.trim().toLowerCase();
  items.push({
    ruleName: "Nationality",
    userValue: profile.nationality || "Not provided",
    requiredCondition: rule.nationalityRequired,
    status: !profile.nationality
      ? "INSUFFICIENT_INFORMATION"
      : natMatch
      ? "ELIGIBLE"
      : "INELIGIBLE",
    reason: !profile.nationality
      ? "Nationality is missing from profile."
      : natMatch
      ? "Matches required nationality."
      : `Requires ${rule.nationalityRequired} nationality.`,
    sourceReference: rule.sourceReference,
  });

  // 5. Domicile (only if required by rule)
  if (rule.domicileState) {
    if (!profile.domicileState) {
      missingFields.push({
        field: "domicileState",
        label: "Domicile State",
        section: "Identity & Contact",
        stepId: "identity",
        href: "/profile?step=identity",
      });
    }
    const domMatch =
      profile.domicileState.trim().toLowerCase() === rule.domicileState.trim().toLowerCase();
    items.push({
      ruleName: "Domicile Requirement",
      userValue: profile.domicileState || "Not provided",
      requiredCondition: rule.domicileState,
      status: !profile.domicileState
        ? "INSUFFICIENT_INFORMATION"
        : domMatch
        ? "ELIGIBLE"
        : "INELIGIBLE",
      reason: domMatch
        ? `Domicile matches ${rule.domicileState}.`
        : `Restricted to ${rule.domicileState} domicile.`,
      sourceReference: rule.sourceReference,
    });
  }

  // 6. Gender (only if required by rule)
  if (rule.genderRequired && rule.genderRequired !== "Any") {
    if (!profile.gender) {
      missingFields.push({
        field: "gender",
        label: "Gender",
        section: "Identity & Contact",
        stepId: "identity",
        href: "/profile?step=identity",
      });
    }
    const genderMatch = profile.gender === rule.genderRequired;
    items.push({
      ruleName: "Gender Condition",
      userValue: profile.gender || "Not provided",
      requiredCondition: rule.genderRequired,
      status: !profile.gender
        ? "INSUFFICIENT_INFORMATION"
        : genderMatch
        ? "ELIGIBLE"
        : "INELIGIBLE",
      reason: genderMatch
        ? "Matches post gender requirement."
        : `Post is open only to ${rule.genderRequired} candidates.`,
      sourceReference: rule.sourceReference,
    });
  }

  // 7. Physical Standards (PST/PET)
  if (rule.physicalStandards) {
    const heightCm = profile.physicalProfile?.heightCm ?? profile.heightCm ?? null;
    if (!heightCm) {
      missingFields.push({
        field: "physicalProfile.heightCm",
        label: "Height (cm)",
        section: "Physical Standards",
        stepId: "physical",
        href: "/profile?step=physical",
      });
    }
    items.push({
      ruleName: "Physical Standards (PST/PET)",
      userValue: heightCm ? `Height: ${heightCm} cm` : "Self-verification required",
      requiredCondition: rule.physicalStandards,
      status: "POTENTIALLY_ELIGIBLE",
      reason: heightCm
        ? `Recorded height (${heightCm} cm); full PST/PET standards verified during physical test.`
        : "Core criteria checked; physical standards must be met during PST/PET.",
      sourceReference: rule.sourceReference,
    });
  }

  // 8. Special / Skill / Certificate Conditions (CCC, Typing, CTET, GATE, etc.)
  const customJoined = rule.customConditions.join(" ");
  if (
    rule.customConditions.length > 0 &&
    (rule.physicalStandards ||
      /CTET|GATE|Unmarried|language|ITI|CCC|typing|WPM/i.test(customJoined))
  ) {
    const allQuals = [
      ...profile.additionalQualifications,
      ...(profile.qualifiedExams ?? []),
      ...(profile.hasCccCertificate ? ["CCC Certificate"] : []),
      ...(profile.typingEnglishWpm ? [`English Typing ${profile.typingEnglishWpm} WPM`] : []),
      ...(profile.typingHindiWpm ? [`Hindi Typing ${profile.typingHindiWpm} WPM`] : []),
    ];

    const needsCcc = /\bCCC\b/i.test(customJoined);
    const needsCtet = /\bCTET\b/i.test(customJoined);
    const needsGate = /\bGATE\b/i.test(customJoined);
    const hasCcc =
      Boolean(profile.hasCccCertificate) ||
      allQuals.some((q) => /CCC/i.test(q));
    const hasCtet = allQuals.some((q) => /CTET/i.test(q));
    const hasGate = allQuals.some((q) => /GATE/i.test(q));

    let specialStatus: EligibilityOutcome = "POTENTIALLY_ELIGIBLE";
    let specialReason =
      "Verify post-specific certifications (e.g., CTET, GATE, trade, or language) in official notification.";

    if (needsCcc && hasCcc) {
      specialStatus = "ELIGIBLE";
      specialReason = "CCC computer certificate requirement satisfied from Candidate Master Profile.";
    } else if (needsCtet && hasCtet) {
      specialStatus = "ELIGIBLE";
      specialReason = "CTET qualification recorded in Candidate Master Profile.";
    } else if (needsGate && hasGate) {
      specialStatus = "ELIGIBLE";
      specialReason = "GATE qualification recorded in Candidate Master Profile.";
    }

    items.push({
      ruleName: "Special / Post-Specific Conditions",
      userValue: allQuals.length > 0 ? allQuals.join(", ") : "None listed",
      requiredCondition: customJoined,
      status: specialStatus,
      reason: specialReason,
      sourceReference: rule.sourceReference,
    });
  }

  // Aggregate overall status deterministically
  let overallStatus: EligibilityOutcome = "ELIGIBLE";
  if (items.some((i) => i.status === "INELIGIBLE")) {
    overallStatus = "INELIGIBLE";
  } else if (items.some((i) => i.status === "INSUFFICIENT_INFORMATION")) {
    overallStatus = "INSUFFICIENT_INFORMATION";
  } else if (items.some((i) => i.status === "POTENTIALLY_ELIGIBLE")) {
    overallStatus = "POTENTIALLY_ELIGIBLE";
  }

  const unverifiedRuleWarning = recruitment.verificationStatus !== "VERIFIED";
  let classification: EligibilityClassification = "ELIGIBLE";
  if (overallStatus === "INELIGIBLE") {
    classification = "NOT_ELIGIBLE";
  } else if (overallStatus === "INSUFFICIENT_INFORMATION") {
    classification = "INSUFFICIENT_INFORMATION";
  } else if (unverifiedRuleWarning) {
    classification = "PENDING_VERIFICATION";
  } else if (overallStatus === "POTENTIALLY_ELIGIBLE") {
    classification = "CONDITIONALLY_ELIGIBLE";
  }

  return {
    recruitmentId: recruitment.id,
    recruitmentTitle: recruitment.title,
    ruleVersion: rule.version,
    overallStatus,
    classification,
    verificationStatus: recruitment.verificationStatus,
    unverifiedRuleWarning,
    computedAgeOnRefDate: ageOnRef,
    effectiveMaxAge,
    items,
    missingFields,
  };
}
