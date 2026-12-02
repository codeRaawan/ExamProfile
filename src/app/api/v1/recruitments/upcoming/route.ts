import { NextRequest, NextResponse } from "next/server";
import { listPublicRecruitments } from "@/lib/db/repositories";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const recruitments = await listPublicRecruitments();
  const upcoming = recruitments.filter((r) => r.status === "UPCOMING" || r.status === "ACTIVE");
  return NextResponse.json({
    apiVersion: "v1",
    count: upcoming.length,
    data: upcoming,
  });
}
