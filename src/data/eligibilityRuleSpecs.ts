import {
  MultiLevelRuleSpec,
  Recruitment,
  RecruitmentPost,
  RuleConditionNode,
} from "@/types/examprofile";

/**
 * Versioned, notification-linked multi-level rule specifications.
 * Preserves corrigendum history and separates Examination, Recruitment, and Post rules.
 */
export const MULTI_LEVEL_RULE_SPECS: Record<string, MultiLevelRuleSpec> = {
  "rec-ssc-cgl-2026": {
    metadata: {
      recruitmentId: "rec-ssc-cgl-2026",
      notificationTitle: "DEMO/SSC/CGL/2026-01 (Corrigendum v2026.2)",
      version: "2026.2-DEMO",
      sourceUrl: "https://ssc.gov.in",
      clause: "Para 5 & 8 (Age & Educational Qualifications)",
      verificationStatus: "ILLUSTRATIVE_DEMO",
      effectiveDate: "2026-11-18",
      corrigendumNote:
        "Corrigendum v2026.2 extended qualification completion deadline to 2026-12-18.",
    },
    previousVersions: [
      {
        recruitmentId: "rec-ssc-cgl-2026",
        notificationTitle: "DEMO/SSC/CGL/2026-01 (Original)",
        version: "2026.1-DEMO",
        sourceUrl: "https://ssc.gov.in",
        clause: "Para 5 & 8",
        verificationStatus: "ILLUSTRATIVE_DEMO",
        effectiveDate: "2026-11-10",
      },
    ],
    examConditions: [
      {
        type: "EQUALS",
        label: "Nationality",
        field: "nationality",
        expected: "Indian",
        clause: "Para 4.1",
      },
      {
        type: "EDUCATION_AT_LEAST",
        label: "Common Graduate Requirement",
        requiredEducation: "GRADUATE",
        clause: "Para 8.1",
      },
    ],
    recruitmentConditions: [
      {
        type: "DATE_BEFORE_OR_ON",
        label: "Qualification Completion Cutoff",
        field: "qualificationCompletionDate",
        deadlineDate: "2026-12-18",
        clause: "Para 8.2 (Corrigendum)",
      },
    ],
    postConditionOverrides: {
      "post-ssc-cgl-aso-css": [
        {
          type: "AGE_RANGE",
          label: "Post Age Limit (ASO CSS)",
          minAge: 20,
          maxAge: 30,
          ageReferenceDate: "2026-08-01",
          applyCategoryRelaxation: true,
          clause: "Para 5.1 (Group B 20-30)",
        },
      ],
      "post-ssc-cgl-iti": [
        {
          type: "AGE_RANGE",
          label: "Post Age Limit (Income Tax Inspector)",
          minAge: 18,
          maxAge: 30,
          ageReferenceDate: "2026-08-01",
          applyCategoryRelaxation: true,
          clause: "Para 5.1 (Group C/B 18-30)",
        },
      ],
      "post-ssc-cgl-si-cbi": [
        {
          type: "AGE_RANGE",
          label: "Post Age Limit (Sub-Inspector CBI)",
          minAge: 20,
          maxAge: 30,
          ageReferenceDate: "2026-08-01",
          applyCategoryRelaxation: true,
          clause: "Para 5.1",
        },
        {
          type: "NUMERIC_MIN",
          label: "Physical Height Standard (CBI SI)",
          field: "heightCm",
          minValue: 165,
          unit: "cm",
          genderOverrides: { Male: 165, Female: 150, Other: 150 },
          clause: "Annexure-XIV (Physical Standards)",
        },
        {
          type: "CONDITIONAL_CLARIFICATION",
          label: "Medical Vision Standard",
          requiredValue: "6/6 & 6/9 distant vision",
          reason: "Verified during CBI Medical Board prior to final appointment.",
          clause: "Annexure-XIV",
        },
      ],
      "post-ssc-cgl-auditor": [
        {
          type: "AGE_RANGE",
          label: "Post Age Limit (Auditor)",
          minAge: 18,
          maxAge: 27,
          ageReferenceDate: "2026-08-01",
          applyCategoryRelaxation: true,
          clause: "Para 5.1 (18-27 yrs)",
        },
      ],
      "post-ssc-cgl-tax-assistant": [
        {
          type: "AGE_RANGE",
          label: "Post Age Limit (Tax Assistant)",
          minAge: 18,
          maxAge: 27,
          ageReferenceDate: "2026-08-01",
          applyCategoryRelaxation: true,
          clause: "Para 5.1 (18-27 yrs)",
        },
        {
          type: "CONDITIONAL_CLARIFICATION",
          label: "Data Entry Speed Test (DEST)",
          requiredValue: "2000 key depressions in 15 mins",
          reason: "Qualifying skill test conducted during Tier-II.",
          clause: "Para 13.8",
        },
      ],
    },
  },
  "rec-bpsc-71-cce": {
    metadata: {
      recruitmentId: "rec-bpsc-71-cce",
      notificationTitle: "DEMO/BPSC/71-CCE/2026",
      version: "2026.1-DEMO",
      sourceUrl: "https://bpsc.bih.nic.in",
      clause: "Clause 3 & 4",
      verificationStatus: "ILLUSTRATIVE_DEMO",
      effectiveDate: "2026-11-18",
    },
    examConditions: [
      {
        type: "EQUALS",
        label: "Nationality",
        field: "nationality",
        expected: "Indian",
        clause: "Clause 2",
      },
      {
        type: "EDUCATION_AT_LEAST",
        label: "Graduate Degree",
        requiredEducation: "GRADUATE",
        clause: "Clause 3",
      },
    ],
    recruitmentConditions: [
      {
        type: "DATE_BEFORE_OR_ON",
        label: "Qualification Cutoff Date",
        field: "qualificationCompletionDate",
        deadlineDate: "2026-12-22",
        clause: "Clause 3.2",
      },
    ],
    postConditionOverrides: {
      "post-bpsc-sdm": [
        {
          type: "AGE_RANGE",
          label: "Post Age Limit (SDM / BAS)",
          minAge: 22,
          maxAge: 37,
          ageReferenceDate: "2026-08-01",
          applyCategoryRelaxation: true,
          clause: "Clause 4.1",
        },
      ],
      "post-bpsc-dsp": [
        {
          type: "AGE_RANGE",
          label: "Post Age Limit (DSP)",
          minAge: 20,
          maxAge: 37,
          ageReferenceDate: "2026-08-01",
          applyCategoryRelaxation: true,
          clause: "Clause 4.2",
        },
        {
          type: "NUMERIC_MIN",
          label: "Physical Height Standard (Bihar Police DSP)",
          field: "heightCm",
          minValue: 165,
          unit: "cm",
          genderOverrides: { Male: 165, Female: 157, Other: 157 },
          clause: "Clause 5 (Physical Measurement)",
        },
      ],
    },
  },
};

/**
 * Builds a normalized MultiLevelRuleSpec for any recruitment cycle dynamically
 * if no custom multi-post override is registered.
 */
export function getRuleSpecForRecruitment(
  recruitment: Recruitment,
  posts: RecruitmentPost[]
): MultiLevelRuleSpec {
  if (MULTI_LEVEL_RULE_SPECS[recruitment.id]) {
    return MULTI_LEVEL_RULE_SPECS[recruitment.id];
  }

  const rule = recruitment.eligibilityRules[0];
  const examConditions: RuleConditionNode[] = [
    {
      type: "EQUALS",
      label: "Nationality",
      field: "nationality",
      expected: rule?.nationalityRequired ?? "Indian",
      clause: "General Eligibility",
    },
    {
      type: "EDUCATION_AT_LEAST",
      label: "Minimum Qualification",
      requiredEducation: rule?.requiredEducation ?? "GRADUATE",
      clause: "Education Clause",
    },
  ];

  const recruitmentConditions: RuleConditionNode[] = [
    {
      type: "DATE_BEFORE_OR_ON",
      label: "Qualification Completion Deadline",
      field: "qualificationCompletionDate",
      deadlineDate: rule?.qualificationDeadline ?? recruitment.applicationEnd,
      clause: "Cutoff Clause",
    },
  ];

  if (rule?.domicileState) {
    recruitmentConditions.push({
      type: "EQUALS",
      label: "Domicile State",
      field: "domicileState",
      expected: rule.domicileState,
      clause: "Domicile Clause",
    });
  }

  const postConditionOverrides: Record<string, RuleConditionNode[]> = {};
  posts.forEach((p) => {
    const nodes: RuleConditionNode[] = [
      {
        type: "AGE_RANGE",
        label: `Post Age Limit (${p.postName})`,
        minAge: p.eligibility.minAge,
        maxAge: p.eligibility.maxAge,
        ageReferenceDate: p.eligibility.ageReferenceDate,
        applyCategoryRelaxation: true,
        relaxationObc: rule?.relaxationObc ?? 3,
        relaxationScSt: rule?.relaxationScSt ?? 5,
        relaxationPwbd: rule?.relaxationPwbd ?? 10,
        clause: "Age Table",
      },
    ];
    if (p.eligibility.physicalStandards) {
      nodes.push({
        type: "CONDITIONAL_CLARIFICATION",
        label: "Physical / Medical Standard",
        requiredValue: p.eligibility.physicalStandards,
        reason: "Verified during physical/medical stage.",
        clause: "Physical Standards",
      });
    }
    postConditionOverrides[p.id] = nodes;
  });

  return {
    metadata: {
      recruitmentId: recruitment.id,
      notificationTitle: recruitment.advtNumber,
      version: rule?.version ?? `${recruitment.year}.1-DEMO`,
      sourceUrl: recruitment.sources[0]?.url ?? "https://india.gov.in",
      clause: "Standard Notification Clause",
      verificationStatus: recruitment.verificationStatus,
      effectiveDate: recruitment.notificationDate,
    },
    examConditions,
    recruitmentConditions,
    postConditionOverrides,
  };
}
