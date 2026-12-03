import { describe, expect, it } from "vitest";
import { isProtectedCandidatePath, isSafeRedirectPath } from "@/lib/routing";
import { computeMasterProfileCompleteness } from "@/lib/profileCompleteness";
import { evaluateEligibility } from "@/lib/eligibilityEngine";
import { RECRUITMENTS } from "@/data/recruitments";
import { Recruitment, UserProfile } from "@/types/examprofile";

const BASE_RECRUITMENT: Recruitment = {
  ...RECRUITMENTS[0],
  id: "rec-test-verified",
  slug: "ssc-cgl-verified-test",
  title: "SSC Combined Graduate Level Examination 2026",
  category: "SSC",
  state: "All India",
  status: "ACTIVE",
  verificationStatus: "VERIFIED",
  eligibilityRules: [
    {
      id: "rule-1",
      version: "v1",
      minAge: 18,
      maxAge: 30,
      ageReferenceDate: "2026-08-01",
      relaxationObc: 3,
      relaxationScSt: 5,
      relaxationPwbd: 10,
      requiredEducation: "GRADUATE",
      qualificationDeadline: "2026-08-01",
      nationalityRequired: "Indian",
      customConditions: ["CCC Certificate preferred"],
      sourceReference: "Official Notification Para 6",
    },
  ],
};

const BASE_PROFILE: UserProfile = {
  id: "cand-1",
  fullName: "Priya Sharma",
  email: "priya@example.com",
  dateOfBirth: "2000-05-10",
  category: "UR",
  gender: "Female",
  domicileState: "Bihar",
  nationality: "Indian",
  highestQualification: "GRADUATE",
  degree: "B.Sc. Mathematics",
  university: "Patna University",
  educationStatus: "COMPLETED",
  qualificationCompletionDate: "2022-06-15",
  additionalQualifications: [],
  preferredExams: ["SSC", "BANKING"],
  preferredStates: ["Bihar", "All India"],
  isPwbd: false,
  hasCccCertificate: true,
};

describe("Batch 11.5 — Routing Safety, Candidate Master Profile & Deterministic Eligibility", () => {
  it("validates safe internal redirect paths and blocks open redirects", () => {
    expect(isSafeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(isSafeRedirectPath("/profile?step=education")).toBe("/profile?step=education");
    expect(isSafeRedirectPath("https://evil.example.com")).toBeNull();
    expect(isSafeRedirectPath("//evil.example.com")).toBeNull();
    expect(isSafeRedirectPath("/\\evil.example.com")).toBeNull();
    expect(isSafeRedirectPath("")).toBeNull();

    expect(isProtectedCandidatePath("/dashboard")).toBe(true);
    expect(isProtectedCandidatePath("/profile")).toBe(true);
    expect(isProtectedCandidatePath("/applications")).toBe(true);
    expect(isProtectedCandidatePath("/jobs")).toBe(false);
    expect(isProtectedCandidatePath("/")).toBe(false);
  });

  it("computes Master Profile completeness without penalizing non-applicable sections", () => {
    const complete = computeMasterProfileCompleteness(BASE_PROFILE);
    expect(complete.percentage).toBe(100);
    expect(complete.missingFields).toHaveLength(0);
    const defenceSec = complete.sections.find((s) => s.id === "defence");
    const physicalSec = complete.sections.find((s) => s.id === "physical");
    expect(defenceSec?.status).toBe("NOT_APPLICABLE");
    expect(physicalSec?.status).toBe("NOT_APPLICABLE");

    const incomplete = computeMasterProfileCompleteness({
      ...BASE_PROFILE,
      dateOfBirth: "",
      domicileState: "",
      preferredExams: ["DEFENCE"],
    });
    expect(incomplete.percentage).toBeLessThan(100);
    expect(incomplete.missingFields).toContain("Date of Birth");
    expect(incomplete.missingFields).toContain("Domicile State");
    expect(incomplete.sections.find((s) => s.id === "physical")?.status).toBe("INCOMPLETE");
  });

  it("evaluates ELIGIBLE for verified recruitment and PENDING_VERIFICATION for unverified rules", () => {
    const verifiedRes = evaluateEligibility(BASE_PROFILE, BASE_RECRUITMENT);
    expect(verifiedRes.overallStatus).toBe("ELIGIBLE");
    expect(verifiedRes.classification).toBe("ELIGIBLE");
    expect(verifiedRes.unverifiedRuleWarning).toBe(false);

    const demoRec: Recruitment = {
      ...BASE_RECRUITMENT,
      verificationStatus: "ILLUSTRATIVE_DEMO",
    };
    const demoRes = evaluateEligibility(BASE_PROFILE, demoRec);
    expect(demoRes.overallStatus).toBe("ELIGIBLE");
    expect(demoRes.classification).toBe("PENDING_VERIFICATION");
    expect(demoRes.unverifiedRuleWarning).toBe(true);
  });

  it("handles pursuing qualifications conditionally and reports missing fields with profile deep links", () => {
    const pursuingRes = evaluateEligibility(
      {
        ...BASE_PROFILE,
        educationStatus: "PURSUING",
        qualificationCompletionDate: "",
      },
      BASE_RECRUITMENT
    );
    expect(pursuingRes.overallStatus).toBe("POTENTIALLY_ELIGIBLE");
    expect(pursuingRes.classification).toBe("CONDITIONALLY_ELIGIBLE");

    const missingDobRes = evaluateEligibility(
      {
        ...BASE_PROFILE,
        dateOfBirth: "",
      },
      BASE_RECRUITMENT
    );
    expect(missingDobRes.overallStatus).toBe("INSUFFICIENT_INFORMATION");
    expect(missingDobRes.classification).toBe("INSUFFICIENT_INFORMATION");
    expect(missingDobRes.missingFields?.some((m) => m.href === "/profile?step=identity")).toBe(true);
  });

  it("applies state domicile restriction on category relaxation and ESM relaxation", () => {
    const stateRec: Recruitment = {
      ...BASE_RECRUITMENT,
      category: "OTHER_STATE_PSC",
      eligibilityRules: [
        {
          ...BASE_RECRUITMENT.eligibilityRules[0],
          domicileState: "Uttar Pradesh",
        },
      ],
    };
    // Candidate is 31 yrs old (born 1995-01-01) and OBC, but domiciled in Bihar -> treated as UR (max 30)
    const outsideStateRes = evaluateEligibility(
      {
        ...BASE_PROFILE,
        dateOfBirth: "1995-01-01",
        category: "OBC",
        domicileState: "Bihar",
      },
      stateRec
    );
    expect(outsideStateRes.overallStatus).toBe("INELIGIBLE");
    expect(outsideStateRes.classification).toBe("NOT_ELIGIBLE");

    // Ex-serviceman age relaxation
    const esmRes = evaluateEligibility(
      {
        ...BASE_PROFILE,
        dateOfBirth: "1994-01-01",
        isExServiceman: true,
        defenceProfile: { serviceYears: 5 },
      },
      BASE_RECRUITMENT
    );
    expect(esmRes.effectiveMaxAge).toBeGreaterThan(30);
    expect(esmRes.overallStatus).toBe("ELIGIBLE");
  });
});
