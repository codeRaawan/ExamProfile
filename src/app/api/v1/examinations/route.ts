import { NextRequest, NextResponse } from "next/server";
import { EXAMINATIONS } from "@/data/examinations";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const category = req.nextUrl.searchParams.get("category");
  const data = category
    ? EXAMINATIONS.filter((e) => e.category === category)
    : EXAMINATIONS;
  return NextResponse.json({
    apiVersion: "v1",
    count: data.length,
    data,
  });
}
