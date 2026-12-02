import {
  EducationLevel,
  EligibilityEvaluationResult,
  EligibilityOutcome,
  EligibilityRule,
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
  const { years: relaxationYears, label: relaxationLabel } = getCategoryRelaxationYears(
    profile.category,
    profile.isPwbd,
    rule
  );
  const effectiveMaxAge = rule.maxAge + relaxationYears;

  // 1. Age Rule
  const ageOnRef = calculateAgeOnDate(profile.dateOfBirth, rule.ageReferenceDate);
  if (ageOnRef === null) {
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

  // 2. Educational Qualification
  const userEduRank = EDUCATION_RANK[profile.highestQualification];
  const reqEduRank = EDUCATION_RANK[rule.requiredEducation];
  if (userEduRank < reqEduRank) {
    items.push({
      ruleName: "Educational Qualification",
      userValue: EDUCATION_LABELS[profile.highestQualification],
      requiredCondition: `${EDUCATION_LABELS[rule.requiredEducation]} or higher`,
      status: "INELIGIBLE",
      reason: `Requires at least ${EDUCATION_LABELS[rule.requiredEducation]}.`,
      sourceReference: rule.sourceReference,
    });
  } else {
    items.push({
      ruleName: "Educational Qualification",
      userValue: EDUCATION_LABELS[profile.highestQualification],
      requiredCondition: `${EDUCATION_LABELS[rule.requiredEducation]} or higher`,
      status: "ELIGIBLE",
      reason: `Meets minimum qualification (${EDUCATION_LABELS[rule.requiredEducation]}).`,
      sourceReference: rule.sourceReference,
    });
  }

  // 3. Qualification Completion Deadline
  if (!profile.qualificationCompletionDate) {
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
      status: "INELIGIBLE",
      reason: `Completed after the cutoff date (${rule.qualificationDeadline}).`,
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

  // 7. Physical / Custom Conditions (cannot be auto-verified from basic profile alone)
  if (rule.physicalStandards) {
    items.push({
      ruleName: "Physical Standards (PST/PET)",
      userValue: "Self-verification required",
      requiredCondition: rule.physicalStandards,
      status: "POTENTIALLY_ELIGIBLE",
      reason: "Core criteria checked; physical standards must be met during PST/PET.",
      sourceReference: rule.sourceReference,
    });
  }

  if (rule.customConditions.length > 0 && (rule.physicalStandards || rule.customConditions.some((c) => /CTET|GATE|Unmarried|language|ITI/i.test(c)))) {
    items.push({
      ruleName: "Special / Post-Specific Conditions",
      userValue:
        profile.additionalQualifications.length > 0
          ? profile.additionalQualifications.join(", ")
          : "None listed",
      requiredCondition: rule.customConditions.join(" "),
      status: "POTENTIALLY_ELIGIBLE",
      reason: "Verify post-specific certifications (e.g., CTET, GATE, trade, or language) in official notification.",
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

  return {
    recruitmentId: recruitment.id,
    recruitmentTitle: recruitment.title,
    ruleVersion: rule.version,
    overallStatus,
    computedAgeOnRefDate: ageOnRef,
    effectiveMaxAge,
    items,
  };
}
