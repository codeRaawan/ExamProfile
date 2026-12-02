import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_NOTIFICATIONS } from "@/data/defaultUser";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    data: DEFAULT_NOTIFICATIONS,
  });
}
