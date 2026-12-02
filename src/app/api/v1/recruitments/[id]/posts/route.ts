import { NextRequest, NextResponse } from "next/server";
import {
  findPublicRecruitmentByIdOrSlug,
  listPublicPostCutoffs,
  listPublicPostsForRecruitment,
} from "@/lib/db/repositories";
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
  const posts = await listPublicPostsForRecruitment(rec.id);
  const cutoffsByPost = await Promise.all(posts.map((p) => listPublicPostCutoffs(p.id)));
  return NextResponse.json({
    apiVersion: "v1",
    count: posts.length,
    data: posts,
    postCutoffs: cutoffsByPost.flat(),
  });
}
