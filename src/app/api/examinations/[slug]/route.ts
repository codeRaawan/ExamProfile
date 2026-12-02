import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/db/prisma";
import { withRateLimit } from "@/lib/apiHelpers";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const limited = withRateLimit(req);
  if (limited) return limited;

  const { slug } = await context.params;
  const prisma = getPrismaClient();

  const exam = await prisma.examination.findFirst({
    where: {
      slug,
      isArchived: false,
      isActive: true,
      organization: { isArchived: false, isActive: true },
    },
    select: {
      id: true,
      slug: true,
      name: true,
      shortName: true,
      category: true,
      frequency: true,
      description: true,
      conductingAuthority: true,
      examUrl: true,
      notificationPortalUrl: true,
      syllabusUrl: true,
      resultPortalUrl: true,
      examType: true,
      examMode: true,
      languageAvailability: true,
      verificationStatus: true,
      organization: {
        select: { id: true, slug: true, name: true, shortName: true, website: true, logoUrl: true },
      },
      recruitments: {
        orderBy: { year: "desc" },
        select: { id: true, slug: true, title: true, year: true, status: true },
      },
    },
  });

  if (!exam) {
    return NextResponse.json({ error: "Examination not found." }, { status: 404 });
  }
  return NextResponse.json({ data: exam });
}
