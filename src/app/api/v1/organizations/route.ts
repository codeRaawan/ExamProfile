import { NextRequest, NextResponse } from "next/server";
import { ORGANIZATIONS } from "@/data/organizations";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  return NextResponse.json({
    apiVersion: "v1",
    count: ORGANIZATIONS.length,
    data: ORGANIZATIONS,
  });
}
