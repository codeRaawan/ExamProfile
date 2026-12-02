import { Recruitment, UserProfile } from "@/types/examprofile";
import { evaluateEligibility } from "@/lib/eligibilityEngine";

export interface RecruitmentRecommendation {
  recruitment: Recruitment;
  score: number;
  reasons: string[];
}

/**
 * Deterministic, transparent job recommendation engine (zero AI).
 * Scores active/upcoming recruitments based on eligibility, preferences, domicile, and vacancies.
 */
export function getDeterministicRecommendations(
  profile: UserProfile,
  recruitments: Recruitment[],
  limit = 6
): RecruitmentRecommendation[] {
  const candidates = recruitments.filter(
    (r) => r.status === "ACTIVE" || r.status === "UPCOMING"
  );

  const scored: RecruitmentRecommendation[] = [];

  for (const rec of candidates) {
    const evalRes = evaluateEligibility(profile, rec);
    if (evalRes.overallStatus === "INELIGIBLE") continue;

    let score = 0;
    const reasons: string[] = [];

    if (evalRes.overallStatus === "ELIGIBLE") {
      score += 40;
      reasons.push("Meets all age & qualification criteria");
    } else if (evalRes.overallStatus === "POTENTIALLY_ELIGIBLE") {
      score += 25;
      reasons.push("Core age & qualification matched (verify physical/special conditions)");
    }

    if (profile.preferredExams.includes(rec.category)) {
      score += 25;
      reasons.push(`Matches preferred category (${rec.category.replace("_", " ")})`);
    }

    if (
      profile.preferredStates.includes(rec.state) ||
      (rec.state === "All India" && profile.preferredStates.includes("All India")) ||
      (profile.domicileState && rec.state === profile.domicileState)
    ) {
      score += 15;
      reasons.push(`Matches state/region (${rec.state})`);
    }

    if (rec.totalVacancies >= 5000) {
      score += 10;
      reasons.push(`High vacancy volume (${rec.totalVacancies.toLocaleString("en-IN")})`);
    }

    if (rec.estimatedInHand >= 60000) {
      score += 10;
      reasons.push(`Strong pay scale (~₹${rec.estimatedInHand.toLocaleString("en-IN")}/mo est.)`);
    }

    scored.push({ recruitment: rec, score, reasons });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
