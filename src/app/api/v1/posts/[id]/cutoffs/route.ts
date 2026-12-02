import { NextRequest, NextResponse } from "next/server";
import { findPublicPostByIdOrSlug, listPublicPostCutoffs } from "@/lib/db/repositories";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const { id } = await params;
  const post = await findPublicPostByIdOrSlug(id);
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  const cutoffs = await listPublicPostCutoffs(post.id);
  return NextResponse.json({ apiVersion: "v1", postId: post.id, count: cutoffs.length, data: cutoffs });
}
