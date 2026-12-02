import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_APPLICATIONS } from "@/data/defaultUser";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";
import { applicationFormSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    data: DEFAULT_APPLICATIONS,
  });
}

export async function POST(req: NextRequest) {
  const limited = withRateLimit(req, 30);
  if (limited) return limited;
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = applicationFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        apiVersion: "v1",
        userId: auth.userId,
        created: true,
        data: {
          id: `app-${Date.now()}`,
          ...parsed.data,
          updatedAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
