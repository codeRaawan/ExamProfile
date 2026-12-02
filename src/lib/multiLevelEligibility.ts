import {
  EducationLevel,
  EligibilityLevelScope,
  ExplainedRuleCheck,
  MultiLevelEligibilityReport,
  MultiLevelOutcome,
  MultiLevelRuleSpec,
  NotificationRuleMetadata,
  PostEligibilityEvaluation,
  Recruitment,
  RecruitmentPost,
  RuleConditionNode,
  UserProfile,
} from "@/types/examprofile";
import { calculateAgeOnDate, EDUCATION_LABELS } from "@/lib/eligibilityEngine";

const EDU_RANK: Record<EducationLevel, number> = {
  TENTH: 1,
  TWELFTH: 2,
  DIPLOMA: 3,
  GRADUATE: 4,
  POST_GRADUATE: 5,
  PHD: 6,
};

function combineAndOutcomes(outcomes: MultiLevelOutcome[]): MultiLevelOutcome {
  if (outcomes.includes("INELIGIBLE")) return "INELIGIBLE";
  if (outcomes.includes("NEEDS_INFORMATION")) return "NEEDS_INFORMATION";
  if (outcomes.includes("CONDITIONAL")) return "CONDITIONAL";
  return "ELIGIBLE";
}

function combineOrOutcomes(outcomes: MultiLevelOutcome[]): MultiLevelOutcome {
  if (outcomes.includes("ELIGIBLE")) return "ELIGIBLE";
  if (outcomes.includes("CONDITIONAL")) return "CONDITIONAL";
  if (outcomes.includes("NEEDS_INFORMATION")) return "NEEDS_INFORMATION";
  return "INELIGIBLE";
}

function computeRelaxation(
  profile: UserProfile,
  obc = 3,
  scSt = 5,
  pwbd = 10
): { years: number; label: string } {
  let years = 0;
  const parts: string[] = [];

  if (profile.category === "OBC") {
    years += obc;
    parts.push(`+${obc}y OBC`);
  } else if (profile.category === "SC" || profile.category === "ST") {
    years += scSt;
    parts.push(`+${scSt}y ${profile.category}`);
  }

  if (profile.isPwbd) {
    years += pwbd;
    parts.push(`+${pwbd}y PwBD`);
  }

  return {
    years,
    label: parts.length > 0 ? parts.join(" + ") : "None (UR/EWS)",
  };
}

export function evaluateRuleNode(
  node: RuleConditionNode,
  profile: UserProfile,
  level: EligibilityLevelScope,
  meta: NotificationRuleMetadata
): { outcome: MultiLevelOutcome; checks: ExplainedRuleCheck[] } {
  const baseMeta = {
    level,
    notificationRef: meta.notificationTitle,
    ruleVersion: meta.version,
  };

  switch (node.type) {
    case "AND": {
      const childResults = node.children.map((c) => evaluateRuleNode(c, profile, level, meta));
      const outcome = combineAndOutcomes(childResults.map((r) => r.outcome));
      return {
        outcome,
        checks: childResults.flatMap((r) => r.checks),
      };
    }

    case "OR": {
      const childResults = node.children.map((c) => evaluateRuleNode(c, profile, level, meta));
      const outcome = combineOrOutcomes(childResults.map((r) => r.outcome));
      // Record a consolidated OR explanation + child details
      const allChecks = childResults.flatMap((r) => r.checks);
      const summaryCheck: ExplainedRuleCheck = {
        ...baseMeta,
        ruleName: node.label ?? "Alternative Eligibility Group (OR)",
        candidateValue:
          outcome === "ELIGIBLE" ? "Satisfied at least one path" : "No path satisfied",
        requiredValue: allChecks.map((c) => c.requiredValue).join(" OR "),
        outcome,
        relaxationApplied: "See branch checks",
        reason:
          outcome === "ELIGIBLE"
            ? "Satisfies at least one alternative condition in OR group."
            : outcome === "NEEDS_INFORMATION"
            ? "Missing candidate information to evaluate alternative paths."
            : "Failed all alternative conditions in OR group.",
        clause: allChecks[0]?.clause ?? meta.clause,
      };
      return { outcome, checks: [summaryCheck] };
    }

    case "AGE_RANGE": {
      const relax = node.applyCategoryRelaxation
        ? computeRelaxation(profile, node.relaxationObc, node.relaxationScSt, node.relaxationPwbd)
        : { years: 0, label: "No relaxation applicable" };
      const effectiveMax = node.maxAge + relax.years;
      const age = calculateAgeOnDate(profile.dateOfBirth, node.ageReferenceDate);

      if (age === null) {
        return {
          outcome: "NEEDS_INFORMATION",
          checks: [
            {
              ...baseMeta,
              ruleName: node.label,
              candidateValue: "DOB missing",
              requiredValue: `${node.minAge}–${effectiveMax} yrs on ${node.ageReferenceDate}`,
              outcome: "NEEDS_INFORMATION",
              relaxationApplied: relax.label,
              reason: "Date of Birth is required to compute exact age.",
              clause: node.clause,
            },
          ],
        };
      }

      const pass = age >= node.minAge && age <= effectiveMax;
      return {
        outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
        checks: [
          {
            ...baseMeta,
            ruleName: node.label,
            candidateValue: `${age} yrs (on ${node.ageReferenceDate})`,
            requiredValue: `${node.minAge}–${effectiveMax} yrs`,
            outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
            relaxationApplied: relax.label,
            reason: pass
              ? `Age ${age} is within ${node.minAge}–${effectiveMax} yrs.`
              : age < node.minAge
              ? `Age ${age} is below minimum ${node.minAge} yrs.`
              : `Age ${age} exceeds maximum ${effectiveMax} yrs.`,
            clause: node.clause,
          },
        ],
      };
    }

    case "EDUCATION_AT_LEAST": {
      const userRank = EDU_RANK[profile.highestQualification];
      const reqRank = EDU_RANK[node.requiredEducation];
      const pass = userRank >= reqRank;
      return {
        outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
        checks: [
          {
            ...baseMeta,
            ruleName: node.label,
            candidateValue: EDUCATION_LABELS[profile.highestQualification],
            requiredValue: `${EDUCATION_LABELS[node.requiredEducation]} or higher`,
            outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
            relaxationApplied: "N/A",
            reason: pass
              ? "Educational qualification meets requirement."
              : `Requires at least ${EDUCATION_LABELS[node.requiredEducation]}.`,
            clause: node.clause,
          },
        ],
      };
    }

    case "DATE_BEFORE_OR_ON": {
      const val = profile[node.field];
      if (!val) {
        return {
          outcome: "NEEDS_INFORMATION",
          checks: [
            {
              ...baseMeta,
              ruleName: node.label,
              candidateValue: "Not provided",
              requiredValue: `On or before ${node.deadlineDate}`,
              outcome: "NEEDS_INFORMATION",
              relaxationApplied: "N/A",
              reason: `Provide ${node.field} to verify deadline compliance.`,
              clause: node.clause,
            },
          ],
        };
      }
      const pass = val <= node.deadlineDate;
      return {
        outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
        checks: [
          {
            ...baseMeta,
            ruleName: node.label,
            candidateValue: val,
            requiredValue: `On or before ${node.deadlineDate}`,
            outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
            relaxationApplied: "N/A",
            reason: pass
              ? `Date ${val} is on or before ${node.deadlineDate}.`
              : `Date ${val} is after cutoff ${node.deadlineDate}.`,
            clause: node.clause,
          },
        ],
      };
    }

    case "NUMERIC_MIN": {
      let requiredMin = node.minValue;
      if (node.genderOverrides) {
        if (!profile.gender) {
          return {
            outcome: "NEEDS_INFORMATION",
            checks: [
              {
                ...baseMeta,
                ruleName: node.label,
                candidateValue: "Gender missing",
                requiredValue: `Minimum ${node.minValue} ${node.unit} (gender-specific)`,
                outcome: "NEEDS_INFORMATION",
                relaxationApplied: "N/A",
                reason: "Gender is required to apply gender-specific physical standard.",
                clause: node.clause,
              },
            ],
          };
        }
        requiredMin = node.genderOverrides[profile.gender] ?? node.minValue;
      }

      const candidateNum = profile[node.field];
      if (candidateNum === undefined || candidateNum === null || Number.isNaN(candidateNum)) {
        return {
          outcome: "NEEDS_INFORMATION",
          checks: [
            {
              ...baseMeta,
              ruleName: node.label,
              candidateValue: "Not provided",
              requiredValue: `>= ${requiredMin} ${node.unit}`,
              outcome: "NEEDS_INFORMATION",
              relaxationApplied: "N/A",
              reason: `Enter ${node.field === "heightCm" ? "height (cm)" : "experience (years)"} to evaluate this post.`,
              clause: node.clause,
            },
          ],
        };
      }

      const pass = candidateNum >= requiredMin;
      return {
        outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
        checks: [
          {
            ...baseMeta,
            ruleName: node.label,
            candidateValue: `${candidateNum} ${node.unit}`,
            requiredValue: `>= ${requiredMin} ${node.unit}`,
            outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
            relaxationApplied: "N/A",
            reason: pass
              ? `${candidateNum} ${node.unit} meets minimum ${requiredMin} ${node.unit}.`
              : `${candidateNum} ${node.unit} is below minimum ${requiredMin} ${node.unit}.`,
            clause: node.clause,
          },
        ],
      };
    }

    case "EQUALS": {
      const rawVal = profile[node.field];
      if (!rawVal) {
        return {
          outcome: "NEEDS_INFORMATION",
          checks: [
            {
              ...baseMeta,
              ruleName: node.label,
              candidateValue: "Not provided",
              requiredValue: node.expected,
              outcome: "NEEDS_INFORMATION",
              relaxationApplied: "N/A",
              reason: `Provide ${node.field} to evaluate this condition.`,
              clause: node.clause,
            },
          ],
        };
      }
      const pass = rawVal.trim().toLowerCase() === node.expected.trim().toLowerCase();
      return {
        outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
        checks: [
          {
            ...baseMeta,
            ruleName: node.label,
            candidateValue: rawVal,
            requiredValue: node.expected,
            outcome: pass ? "ELIGIBLE" : "INELIGIBLE",
            relaxationApplied: "N/A",
            reason: pass ? `Matches ${node.expected}.` : `Requires ${node.expected}.`,
            clause: node.clause,
          },
        ],
      };
    }

    case "CONDITIONAL_CLARIFICATION": {
      return {
        outcome: "CONDITIONAL",
        checks: [
          {
            ...baseMeta,
            ruleName: node.label,
            candidateValue: "Pending verification / clarification",
            requiredValue: node.requiredValue,
            outcome: "CONDITIONAL",
            relaxationApplied: "N/A",
            reason: node.reason,
            clause: node.clause,
          },
        ],
      };
    }
  }
}

function detectContextualFieldsNeeded(
  spec: MultiLevelRuleSpec,
  posts: RecruitmentPost[]
): Array<"gender" | "heightCm" | "experienceYears"> {
  const fields = new Set<"gender" | "heightCm" | "experienceYears">();

  const walk = (node: RuleConditionNode) => {
    if (node.type === "AND" || node.type === "OR") {
      node.children.forEach(walk);
    } else if (node.type === "NUMERIC_MIN") {
      fields.add(node.field);
      if (node.genderOverrides) fields.add("gender");
    } else if (node.type === "EQUALS" && node.field === "gender") {
      fields.add("gender");
    }
  };

  spec.examConditions.forEach(walk);
  spec.recruitmentConditions.forEach(walk);
  posts.forEach((p) => {
    (spec.postConditionOverrides[p.id] ?? []).forEach(walk);
  });

  return Array.from(fields);
}

export function evaluateMultiLevelEligibility(
  profile: UserProfile,
  recruitment: Recruitment,
  posts: RecruitmentPost[],
  spec: MultiLevelRuleSpec
): MultiLevelEligibilityReport {
  const examChecks = spec.examConditions.flatMap(
    (c) => evaluateRuleNode(c, profile, "EXAMINATION", spec.metadata).checks
  );
  const examOutcome = combineAndOutcomes(examChecks.map((c) => c.outcome));

  const recChecks = spec.recruitmentConditions.flatMap(
    (c) => evaluateRuleNode(c, profile, "RECRUITMENT", spec.metadata).checks
  );
  const recruitmentOutcome = combineAndOutcomes([
    examOutcome,
    ...recChecks.map((c) => c.outcome),
  ]);

  const sharedChecks = [...examChecks, ...recChecks];

  const postEvaluations: PostEligibilityEvaluation[] = posts.map((post) => {
    const postNodes = spec.postConditionOverrides[post.id] ?? [
      {
        type: "AGE_RANGE",
        label: `Post Age Limit (${post.postName})`,
        minAge: post.eligibility.minAge,
        maxAge: post.eligibility.maxAge,
        ageReferenceDate: post.eligibility.ageReferenceDate,
        applyCategoryRelaxation: true,
        clause: "Post Table",
      },
      {
        type: "EDUCATION_AT_LEAST",
        label: `Post Qualification (${post.postName})`,
        requiredEducation: post.eligibility.requiredEducation,
        clause: "Post Table",
      },
    ];

    const postChecks = postNodes.flatMap(
      (n) => evaluateRuleNode(n, profile, "POST", spec.metadata).checks
    );
    const combinedChecks = [...sharedChecks, ...postChecks];
    const outcome = combineAndOutcomes(combinedChecks.map((c) => c.outcome));

    const missingFields = combinedChecks
      .filter((c) => c.outcome === "NEEDS_INFORMATION")
      .map((c) => c.ruleName);

    const ageCheck =
      postChecks.find((c) => c.ruleName.toLowerCase().includes("age")) ??
      recChecks.find((c) => c.ruleName.toLowerCase().includes("age"));

    return {
      postId: post.id,
      postName: post.postName,
      outcome,
      ageCriteriaSummary: `${post.eligibility.minAge}–${post.eligibility.maxAge} yrs (as on ${post.eligibility.ageReferenceDate})`,
      educationSummary: post.eligibility.qualification,
      additionalConditions: [
        ...(post.eligibility.physicalStandards ? [post.eligibility.physicalStandards] : []),
        ...post.eligibility.postSpecificNotes,
      ],
      missingFields,
      applicableRelaxation: ageCheck?.relaxationApplied ?? "Standard category relaxation",
      checks: combinedChecks,
    };
  });

  return {
    recruitmentId: recruitment.id,
    recruitmentTitle: recruitment.title,
    ruleVersion: spec.metadata.version,
    notificationRef: spec.metadata.notificationTitle,
    examOutcome,
    recruitmentOutcome,
    examAndRecruitmentChecks: sharedChecks,
    postEvaluations,
    contextualFieldsNeeded: detectContextualFieldsNeeded(spec, posts),
  };
}
