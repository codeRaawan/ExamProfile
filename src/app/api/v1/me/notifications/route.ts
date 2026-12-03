import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/db/prisma";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const prisma = getPrismaClient();
  const rows = await prisma.userNotification.findMany({
    where: { userId: auth.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    count: rows.length,
    data: rows,
  });
}
