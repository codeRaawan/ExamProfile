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

  const org = await prisma.organization.findFirst({
    where: { slug, isArchived: false, isActive: true },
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
      examinations: {
        where: { isArchived: false, isActive: true },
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
          verificationStatus: true,
        },
      },
    },
  });

  if (!org) {
    return NextResponse.json({ error: "Organisation not found." }, { status: 404 });
  }
  return NextResponse.json({ data: org });
}
