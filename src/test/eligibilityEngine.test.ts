import { describe, expect, it } from "vitest";
import {
  calculateAgeOnDate,
  evaluateEligibility,
  getCategoryRelaxationYears,
} from "@/lib/eligibilityEngine";
import { RECRUITMENTS } from "@/data/recruitments";
import { DEFAULT_USER_PROFILE } from "@/data/defaultUser";
import { UserProfile } from "@/types/examprofile";

describe("Eligibility Engine", () => {
  it("calculates exact age on reference date across month/day boundaries", () => {
    expect(calculateAgeOnDate("2000-08-01", "2026-08-01")).toBe(26);
    expect(calculateAgeOnDate("2000-08-02", "2026-08-01")).toBe(25);
    expect(calculateAgeOnDate("", "2026-08-01")).toBeNull();
  });

  it("applies OBC, SC/ST, and PwBD category age relaxations deterministically", () => {
    const sscCgl = RECRUITMENTS.find((r) => r.slug === "ssc-cgl-2026")!;
    const rule = sscCgl.eligibilityRules[0];

    expect(getCategoryRelaxationYears("UR", false, rule).years).toBe(0);
    expect(getCategoryRelaxationYears("OBC", false, rule).years).toBe(3);
    expect(getCategoryRelaxationYears("SC", false, rule).years).toBe(5);
    expect(getCategoryRelaxationYears("ST", false, rule).years).toBe(5);
    expect(getCategoryRelaxationYears("OBC", true, rule).years).toBe(13);
  });

  it("evaluates eligible graduate OBC candidate for SSC CGL 2026 as ELIGIBLE", () => {
    const sscCgl = RECRUITMENTS.find((r) => r.slug === "ssc-cgl-2026")!;
    const res = evaluateEligibility(DEFAULT_USER_PROFILE, sscCgl);
    expect(res.overallStatus).toBe("ELIGIBLE");
    expect(res.effectiveMaxAge).toBe(33);
  });

  it("rejects under-qualified candidate when recruitment requires GRADUATE", () => {
    const sscCgl = RECRUITMENTS.find((r) => r.slug === "ssc-cgl-2026")!;
    const tenthProfile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      highestQualification: "TENTH",
    };
    const res = evaluateEligibility(tenthProfile, sscCgl);
    expect(res.overallStatus).toBe("INELIGIBLE");
  });

  it("marks missing DOB as INSUFFICIENT_INFORMATION", () => {
    const sscCgl = RECRUITMENTS.find((r) => r.slug === "ssc-cgl-2026")!;
    const noDobProfile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      dateOfBirth: "",
    };
    const res = evaluateEligibility(noDobProfile, sscCgl);
    expect(res.overallStatus).toBe("INSUFFICIENT_INFORMATION");
  });

  it("marks physical-standard posts as POTENTIALLY_ELIGIBLE when core criteria pass", () => {
    const sscGd = RECRUITMENTS.find((r) => r.slug === "ssc-gd-constable-2026")!;
    const youngProfile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      dateOfBirth: "2005-05-10",
    };
    const res = evaluateEligibility(youngProfile, sscGd);
    expect(res.overallStatus).toBe("POTENTIALLY_ELIGIBLE");
  });
});
