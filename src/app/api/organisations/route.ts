import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/db/prisma";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const prisma = getPrismaClient();
  const q = req.nextUrl.searchParams.get("search")?.trim();
  const type = req.nextUrl.searchParams.get("type")?.trim();

  const items = await prisma.organization.findMany({
    where: {
      isArchived: false,
      isActive: true,
      ...(type ? { type } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { shortName: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      shortName: true,
      type: true,
      website: true,
      portalUrl: true,
      logoUrl: true,
      headquarters: true,
      state: true,
      city: true,
      description: true,
      verificationStatus: true,
      officialSourceUrl: true,
      sourceTitle: true,
      _count: { select: { examinations: { where: { isArchived: false, isActive: true } } } },
    },
  });

  return NextResponse.json({ count: items.length, data: items });
}
