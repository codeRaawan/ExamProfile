import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/db/prisma";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = requireApiUser(req);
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
  const auth = requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as { recruitmentId?: string };
    if (!body.recruitmentId) {
      return NextResponse.json({ error: "recruitmentId is required" }, { status: 400 });
    }
    const prisma = getPrismaClient();
    const created = await prisma.bookmark.upsert({
      where: {
        userId_recruitmentId: {
          userId: auth.userId,
          recruitmentId: body.recruitmentId,
        },
      },
      update: {},
      create: {
        userId: auth.userId,
        recruitmentId: body.recruitmentId,
      },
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
    return NextResponse.json({ error: "Invalid JSON body or unknown recruitmentId" }, { status: 400 });
  }
}
