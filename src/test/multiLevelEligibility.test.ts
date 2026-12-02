import { describe, expect, it } from "vitest";
import { RECRUITMENTS } from "@/data/recruitments";
import { DEFAULT_USER_PROFILE } from "@/data/defaultUser";
import { getPostsForRecruitment } from "@/data/posts";
import {
  getRuleSpecForRecruitment,
  MULTI_LEVEL_RULE_SPECS,
} from "@/data/eligibilityRuleSpecs";
import {
  evaluateMultiLevelEligibility,
  evaluateRuleNode,
} from "@/lib/multiLevelEligibility";
import { UserProfile } from "@/types/examprofile";

describe("Advanced Multi-Level Eligibility Engine", () => {
  const sscCgl = RECRUITMENTS.find((r) => r.slug === "ssc-cgl-2026")!;
  const sscPosts = getPostsForRecruitment(sscCgl);
  const sscSpec = getRuleSpecForRecruitment(sscCgl, sscPosts);

  it("evaluates multiple posts independently under one examination (eligible for ASO, needs info/conditional for CBI SI)", () => {
    const report = evaluateMultiLevelEligibility(
      DEFAULT_USER_PROFILE,
      sscCgl,
      sscPosts,
      sscSpec
    );

    expect(report.examOutcome).toBe("ELIGIBLE");
    expect(report.recruitmentOutcome).toBe("ELIGIBLE");

    const aso = report.postEvaluations.find((p) => p.postId === "post-ssc-cgl-aso-css")!;
    const cbi = report.postEvaluations.find((p) => p.postId === "post-ssc-cgl-si-cbi")!;
    const ta = report.postEvaluations.find((p) => p.postId === "post-ssc-cgl-tax-assistant")!;

    expect(aso.outcome).toBe("ELIGIBLE");
    // Without heightCm, CBI SI returns NEEDS_INFORMATION
    expect(cbi.outcome).toBe("NEEDS_INFORMATION");
    // Tax Assistant has DEST conditional check
    expect(ta.outcome).toBe("CONDITIONAL");
  });

  it("evaluates physical eligibility with gender-specific height overrides", () => {
    const tallMale: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      gender: "Male",
      heightCm: 170,
    };
    const shortMale: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      gender: "Male",
      heightCm: 160,
    };
    const femaleMeetingFemaleStd: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      gender: "Female",
      heightCm: 152,
    };

    const r1 = evaluateMultiLevelEligibility(tallMale, sscCgl, sscPosts, sscSpec);
    const r2 = evaluateMultiLevelEligibility(shortMale, sscCgl, sscPosts, sscSpec);
    const r3 = evaluateMultiLevelEligibility(
      femaleMeetingFemaleStd,
      sscCgl,
      sscPosts,
      sscSpec
    );

    // Tall male passes height, remaining check is medical vision (CONDITIONAL)
    expect(r1.postEvaluations.find((p) => p.postId === "post-ssc-cgl-si-cbi")!.outcome).toBe(
      "CONDITIONAL"
    );
    // Short male fails height conclusively (INELIGIBLE)
    expect(r2.postEvaluations.find((p) => p.postId === "post-ssc-cgl-si-cbi")!.outcome).toBe(
      "INELIGIBLE"
    );
    // Female at 152cm passes 150cm female threshold
    expect(r3.postEvaluations.find((p) => p.postId === "post-ssc-cgl-si-cbi")!.outcome).toBe(
      "CONDITIONAL"
    );
  });

  it("supports AND / OR nested condition groups", () => {
    const nodeResult = evaluateRuleNode(
      {
        type: "OR",
        label: "Graduate OR (Diploma + 2 yrs experience)",
        children: [
          {
            type: "EDUCATION_AT_LEAST",
            label: "Graduate",
            requiredEducation: "GRADUATE",
            clause: "C1",
          },
          {
            type: "AND",
            children: [
              {
                type: "EDUCATION_AT_LEAST",
                label: "Diploma",
                requiredEducation: "DIPLOMA",
                clause: "C2",
              },
              {
                type: "NUMERIC_MIN",
                label: "Experience >= 2 yrs",
                field: "experienceYears",
                minValue: 2,
                unit: "yrs",
                clause: "C3",
              },
            ],
          },
        ],
      },
      { ...DEFAULT_USER_PROFILE, highestQualification: "DIPLOMA", experienceYears: 3 },
      "POST",
      sscSpec.metadata
    );

    expect(nodeResult.outcome).toBe("ELIGIBLE");
  });

  it("handles age boundaries, category relaxation, and different age reference dates", () => {
    // Auditor max age is 27 (+3 OBC = 30). Born 1995-08-01 -> 31 on 2026-08-01 (INELIGIBLE)
    const olderCandidate: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      dateOfBirth: "1995-08-01",
      category: "OBC",
    };
    const report = evaluateMultiLevelEligibility(olderCandidate, sscCgl, sscPosts, sscSpec);
    const auditor = report.postEvaluations.find((p) => p.postId === "post-ssc-cgl-auditor")!;
    const aso = report.postEvaluations.find((p) => p.postId === "post-ssc-cgl-aso-css")!;

    expect(auditor.outcome).toBe("INELIGIBLE");
    // ASO max age is 30 (+3 OBC = 33) -> still ELIGIBLE!
    expect(aso.outcome).toBe("ELIGIBLE");
  });

  it("re-evaluates affected candidates when corrigendum changes rule version & deadline", () => {
    const lateGrad: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      qualificationCompletionDate: "2026-12-10",
    };

    // Original v2026.1 had an earlier hypothetical deadline 2026-11-30
    const oldSpec = {
      ...MULTI_LEVEL_RULE_SPECS["rec-ssc-cgl-2026"],
      metadata: MULTI_LEVEL_RULE_SPECS["rec-ssc-cgl-2026"].previousVersions![0],
      recruitmentConditions: [
        {
          type: "DATE_BEFORE_OR_ON" as const,
          label: "Qualification Completion Cutoff",
          field: "qualificationCompletionDate" as const,
          deadlineDate: "2026-11-30",
          clause: "Para 8.2 (Original)",
        },
      ],
    };

    const beforeCorrigendum = evaluateMultiLevelEligibility(
      lateGrad,
      sscCgl,
      sscPosts,
      oldSpec
    );
    const afterCorrigendum = evaluateMultiLevelEligibility(
      lateGrad,
      sscCgl,
      sscPosts,
      sscSpec
    );

    expect(beforeCorrigendum.recruitmentOutcome).toBe("INELIGIBLE");
    expect(afterCorrigendum.recruitmentOutcome).toBe("ELIGIBLE");
    expect(afterCorrigendum.ruleVersion).toBe("2026.2-DEMO");
  });
});
