import { NextRequest, NextResponse } from "next/server";
import { getPublishedDrpeProfileBySlug } from "@/lib/db/repositories";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const { slug } = await context.params;
  const published = await getPublishedDrpeProfileBySlug(slug);
  if (!published) {
    return NextResponse.json({ published: null }, { status: 200 });
  }
  return NextResponse.json({ published });
}
