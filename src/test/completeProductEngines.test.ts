import { describe, expect, it } from "vitest";
import { calculateDeterministicSalary } from "@/lib/salaryCalculator";
import { detectExamClashes } from "@/lib/clashDetector";
import { detectNotificationChanges } from "@/lib/changeDetector";
import { getDeterministicRecommendations } from "@/lib/recommendationEngine";
import {
  checkRateLimit,
  hashPassword,
  sanitizeTextInput,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/security";
import { RECRUITMENTS } from "@/data/recruitments";
import { DEFAULT_APPLICATIONS, DEFAULT_USER_PROFILE } from "@/data/defaultUser";

describe("Deterministic Salary, Clash, Change, Recommendation & Security Engines", () => {
  it("calculates deterministic salary across City X/Y/Z and effective rate schedules", () => {
    const cityX = calculateDeterministicSalary({
      basicPay: 44900,
      payLevel: "Level 7",
      cityClass: "X",
      scheduleId: "cpc7-2026-h2",
    });
    const cityZ = calculateDeterministicSalary({
      basicPay: 44900,
      payLevel: "Level 7",
      cityClass: "Z",
      scheduleId: "cpc7-2026-h2",
    });

    expect(cityX.officialBasicPay).toBe(44900);
    expect(cityX.hraAmount).toBe(Math.round((44900 * 30) / 100));
    expect(cityZ.hraAmount).toBe(Math.round((44900 * 10) / 100));
    expect(cityX.estimatedInHandPay).toBeGreaterThan(cityZ.estimatedInHandPay);
  });

  it("detects exact exam-date clashes while ignoring broad tentative windows", () => {
    const rec1 = {
      ...RECRUITMENTS[0],
      dates: [
        {
          id: "d-exact-1",
          label: "Tier-I Exam",
          eventType: "EXAM" as const,
          date: "2027-02-14",
          isTentative: false,
        },
      ],
    };
    const rec2 = {
      ...RECRUITMENTS[10], // rec-rrb-ntpc-2026
      dates: [
        {
          id: "d-exact-2",
          label: "CBT-1 Exam",
          eventType: "EXAM" as const,
          date: "2027-02-14",
          isTentative: false,
        },
      ],
    };

    const clashes = detectExamClashes(DEFAULT_APPLICATIONS, [rec1, rec2]);
    expect(clashes.length).toBe(1);
    expect(clashes[0].date).toBe("2027-02-14");

    // Tentative dates must NOT trigger false clashes
    const tentativeClashes = detectExamClashes(DEFAULT_APPLICATIONS, [
      {
        ...rec1,
        dates: [{ ...rec1.dates[0], isTentative: true }],
      },
      rec2,
    ]);
    expect(tentativeClashes.length).toBe(0);
  });

  it("detects notification text diffs and routes scanned PDFs to manual review", () => {
    const diff = detectNotificationChanges(
      "Last Date: 2026-12-10\nTotal Vacancies: 14000",
      "Last Date: 2026-12-18\nTotal Vacancies: 14500"
    );
    expect(diff.hasChanges).toBe(true);
    expect(diff.requiresManualReview).toBe(false);
    expect(diff.detectedCategories).toContain("DEADLINE_EXTENSION");
    expect(diff.detectedCategories).toContain("VACANCY_REVISION");

    const scanned = detectNotificationChanges("prev", "", true);
    expect(scanned.requiresManualReview).toBe(true);
  });

  it("produces deterministic recommendations with transparent matching reasons", () => {
    const recs = getDeterministicRecommendations(DEFAULT_USER_PROFILE, RECRUITMENTS, 5);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].reasons.length).toBeGreaterThan(0);
    expect(recs[0].score).toBeGreaterThanOrEqual(recs[recs.length - 1].score);
  });

  it("hashes passwords, signs/verifies session tokens, rate-limits, and sanitizes input", () => {
    const hash = hashPassword("SecurePass#2026");
    expect(verifyPassword("SecurePass#2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);

    const token = signSessionToken({
      userId: "user-1",
      role: "STUDENT",
      exp: Date.now() + 60_000,
    });
    const verified = verifySessionToken(token);
    expect(verified.valid).toBe(true);
    expect(verified.payload?.userId).toBe("user-1");

    expect(sanitizeTextInput("<script>alert(1)</script>Hello")).toBe("alert(1)Hello");

    const rl1 = checkRateLimit("test-bucket", 2, 60_000);
    const rl2 = checkRateLimit("test-bucket", 2, 60_000);
    const rl3 = checkRateLimit("test-bucket", 2, 60_000);
    expect(rl1.allowed).toBe(true);
    expect(rl2.allowed).toBe(true);
    expect(rl3.allowed).toBe(false);
  });
});
