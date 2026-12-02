import { NextRequest, NextResponse } from "next/server";
import { RECRUITMENTS } from "@/data/recruitments";
import { getPostsForRecruitment } from "@/data/posts";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const { id } = await params;
  const rec = RECRUITMENTS.find((r) => r.id === id || r.slug === id);
  if (!rec) {
    return NextResponse.json({ error: "Recruitment not found" }, { status: 404 });
  }
  const posts = getPostsForRecruitment(rec);
  return NextResponse.json({ apiVersion: "v1", count: posts.length, data: posts });
}
