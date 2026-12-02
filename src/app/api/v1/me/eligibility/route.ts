import { NextRequest, NextResponse } from "next/server";
import { RECRUITMENTS } from "@/data/recruitments";
import { DEFAULT_USER_PROFILE } from "@/data/defaultUser";
import { evaluateEligibility } from "@/lib/eligibilityEngine";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const results = RECRUITMENTS.map((rec) => evaluateEligibility(DEFAULT_USER_PROFILE, rec));
  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    count: results.length,
    data: results,
  });
}
