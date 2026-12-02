import { NextRequest, NextResponse } from "next/server";
import { POST_CUTOFFS } from "@/data/posts";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const { id } = await params;
  const cutoffs = POST_CUTOFFS.filter((c) => c.postId === id);
  return NextResponse.json({ apiVersion: "v1", postId: id, count: cutoffs.length, data: cutoffs });
}
