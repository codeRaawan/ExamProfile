import { NextRequest, NextResponse } from "next/server";
import { RecruitmentCategory } from "@prisma/client";
import { getPrismaClient } from "@/lib/db/prisma";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const prisma = getPrismaClient();
  const sp = req.nextUrl.searchParams;
  const q = sp.get("search")?.trim();
  const category = sp.get("category") as RecruitmentCategory | null;
  const organizationSlug = sp.get("organisation")?.trim();

  const items = await prisma.examination.findMany({
    where: {
      isArchived: false,
      isActive: true,
      organization: { isArchived: false, isActive: true },
      ...(category ? { category } : {}),
      ...(organizationSlug ? { organization: { slug: organizationSlug, isArchived: false } } : {}),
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
      category: true,
      frequency: true,
      description: true,
      examUrl: true,
      notificationPortalUrl: true,
      syllabusUrl: true,
      resultPortalUrl: true,
      examMode: true,
      languageAvailability: true,
      verificationStatus: true,
      organization: {
        select: { id: true, slug: true, name: true, shortName: true, logoUrl: true },
      },
      _count: { select: { recruitments: true } },
    },
  });

  return NextResponse.json({ count: items.length, data: items });
}
