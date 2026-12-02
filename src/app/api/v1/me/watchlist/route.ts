import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_BOOKMARKS } from "@/data/defaultUser";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    data: DEFAULT_BOOKMARKS.map((recruitmentId) => ({
      recruitmentId,
      userId: auth.userId,
    })),
  });
}

export async function POST(req: NextRequest) {
  const limited = withRateLimit(req, 30);
  if (limited) return limited;
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as { recruitmentId?: string };
    if (!body.recruitmentId) {
      return NextResponse.json({ error: "recruitmentId is required" }, { status: 400 });
    }
    return NextResponse.json(
      {
        apiVersion: "v1",
        userId: auth.userId,
        recruitmentId: body.recruitmentId,
        addedAt: new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
