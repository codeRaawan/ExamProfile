import { NextRequest, NextResponse } from "next/server";
import { findPublicRecruitmentByIdOrSlug } from "@/lib/db/repositories";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const { id } = await params;
  const rec = await findPublicRecruitmentByIdOrSlug(id);
  if (!rec) {
    return NextResponse.json({ error: "Recruitment not found" }, { status: 404 });
  }
  return NextResponse.json({
    apiVersion: "v1",
    recruitmentId: rec.id,
    totalVacancies: rec.totalVacancies,
    data: rec.vacancies,
  });
}
