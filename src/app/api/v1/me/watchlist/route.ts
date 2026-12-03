import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPrismaClient } from "@/lib/db/prisma";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";

const watchlistSchema = z.object({
  recruitmentId: z.string().trim().min(1).max(100),
});

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const prisma = getPrismaClient();
  const rows = await prisma.bookmark.findMany({
    where: { userId: auth.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    data: rows.map((b) => ({
      id: b.id,
      recruitmentId: b.recruitmentId,
      userId: b.userId,
      createdAt: b.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: NextRequest) {
  const limited = withRateLimit(req, 30);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = watchlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "recruitmentId is required" }, { status: 400 });
  }

  const prisma = getPrismaClient();
  try {
    const created = await prisma.$transaction(async (tx) => {
      const existingProfile = await tx.userProfile.findFirst({
        where: { OR: [{ id: auth.userId }, { userId: auth.userId }] },
        select: { id: true },
      });
      let profileId = existingProfile?.id;
      if (!profileId) {
        const user = await tx.user.findUnique({
          where: { id: auth.userId },
          select: { id: true, name: true, email: true },
        });
        if (!user) throw new Error("USER_NOT_FOUND");
        const createdProfile = await tx.userProfile.create({
          data: {
            id: user.id,
            userId: user.id,
            fullName: user.name,
            email: user.email,
          },
        });
        profileId = createdProfile.id;
      }

      return tx.bookmark.upsert({
        where: {
          userId_recruitmentId: {
            userId: profileId,
            recruitmentId: parsed.data.recruitmentId,
          },
        },
        update: {},
        create: {
          userId: profileId,
          recruitmentId: parsed.data.recruitmentId,
        },
      });
    });

    return NextResponse.json(
      {
        apiVersion: "v1",
        userId: auth.userId,
        recruitmentId: created.recruitmentId,
        addedAt: created.createdAt.toISOString(),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid recruitmentId or user profile unavailable" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const limited = withRateLimit(req, 30);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const recruitmentId = req.nextUrl.searchParams.get("recruitmentId")?.trim();
  if (!recruitmentId) {
    return NextResponse.json({ error: "recruitmentId query parameter is required" }, { status: 400 });
  }

  const prisma = getPrismaClient();
  const deleted = await prisma.bookmark.deleteMany({
    where: { userId: auth.userId, recruitmentId },
  });

  return NextResponse.json({
    apiVersion: "v1",
    deletedCount: deleted.count,
  });
}
