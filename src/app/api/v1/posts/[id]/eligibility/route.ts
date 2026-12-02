import { NextRequest, NextResponse } from "next/server";
import { RECRUITMENT_POSTS } from "@/data/posts";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const { id } = await params;
  const post = RECRUITMENT_POSTS.find((p) => p.id === id || p.slug === id);
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  return NextResponse.json({ apiVersion: "v1", postId: post.id, data: post.eligibility });
}
