import { NextRequest, NextResponse } from "next/server";
import { RECRUITMENTS } from "@/data/recruitments";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const upcoming = RECRUITMENTS.filter(
    (r) => r.status === "ACTIVE" || r.status === "UPCOMING"
  ).sort((a, b) => a.applicationEnd.localeCompare(b.applicationEnd));

  return NextResponse.json({
    apiVersion: "v1",
    count: upcoming.length,
    data: upcoming,
  });
}
