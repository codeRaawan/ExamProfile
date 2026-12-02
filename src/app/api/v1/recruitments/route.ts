import { NextRequest, NextResponse } from "next/server";
import {
  listPublicExaminations,
  listPublicOrganizations,
  listPublicRecruitments,
} from "@/lib/db/repositories";
import { DEFAULT_JOB_FILTERS, filterAndSortRecruitments } from "@/lib/jobFilters";
import { withRateLimit } from "@/lib/apiHelpers";
import { RecruitmentCategory, RecruitmentStatus } from "@/types/examprofile";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? "";
  const category = sp.get("category") as RecruitmentCategory | null;
  const status = (sp.get("status") as RecruitmentStatus | null) ?? "ALL";
  const page = Math.max(1, Number(sp.get("page") ?? "1"));
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit") ?? "10")));

  const [recruitments, organizations, examinations] = await Promise.all([
    listPublicRecruitments(),
    listPublicOrganizations(),
    listPublicExaminations(),
  ]);

  const filtered = filterAndSortRecruitments(
    recruitments,
    {
      ...DEFAULT_JOB_FILTERS,
      search: q,
      categories: category ? [category] : [],
      status,
    },
    organizations,
    examinations
  );

  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);

  return NextResponse.json({
    apiVersion: "v1",
    page,
    limit,
    total: filtered.length,
    data: items,
  });
}
