import { NextRequest, NextResponse } from "next/server";
import { listPublicOrganizations } from "@/lib/db/repositories";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const data = await listPublicOrganizations();
  return NextResponse.json({
    apiVersion: "v1",
    count: data.length,
    data,
  });
}
