import { NextRequest, NextResponse } from "next/server";
import { listPublicSyllabiAndPapers } from "@/lib/db/repositories";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const sp = req.nextUrl.searchParams;
  const examinationId = sp.get("examinationId") ?? undefined;
  const recruitmentId = sp.get("recruitmentId") ?? undefined;
  const includeHistorical = sp.get("includeHistorical") !== "false";

  const { syllabi, papers } = await listPublicSyllabiAndPapers({
    examinationId,
    recruitmentId,
    includeHistorical,
  });

  return NextResponse.json({
    apiVersion: "v1",
    syllabi,
    papers,
  });
}
