import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";
import { sanitizeTextInput } from "@/lib/security";

export async function POST(req: NextRequest) {
  const limited = withRateLimit(req, 30);
  if (limited) return limited;
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as {
      recruitmentId?: string;
      eventId?: string;
      response?: string;
    };
    if (!body.recruitmentId || !body.eventId || !body.response) {
      return NextResponse.json(
        { error: "recruitmentId, eventId, and response are required" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        apiVersion: "v1",
        recorded: true,
        data: {
          userId: auth.userId,
          recruitmentId: sanitizeTextInput(body.recruitmentId),
          eventId: sanitizeTextInput(body.eventId),
          response: sanitizeTextInput(body.response),
          responseTimestamp: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
