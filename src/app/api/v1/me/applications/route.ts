import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPrismaClient } from "@/lib/db/prisma";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";
import { sanitizeTextInput } from "@/lib/security";

const upsertApplicationSchema = z.object({
  recruitmentId: z.string().trim().min(1).max(100),
  status: z
    .enum([
      "INTERESTED",
      "NOT_APPLIED",
      "APPLIED",
      "ADMIT_CARD_RELEASED",
      "EXAMINATION_SCHEDULED",
      "APPEARED",
      "RESULT_AWAITED",
      "SELECTED",
      "REJECTED",
    ])
    .default("INTERESTED"),
  notes: z.string().max(1000).optional(),
  applicationNumber: z.string().max(100).optional(),
});

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const prisma = getPrismaClient();
  const rows = await prisma.userApplication.findMany({
    where: { userId: auth.userId, isArchived: false },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    count: rows.length,
    data: rows,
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

  const parsed = upsertApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid application payload" },
      { status: 400 }
    );
  }

  const prisma = getPrismaClient();
  try {
    const record = await prisma.$transaction(async (tx) => {
      const rec = await tx.recruitment.findUnique({
        where: { id: parsed.data.recruitmentId },
        select: { id: true },
      });
      if (!rec) {
        throw new Error("RECRUITMENT_NOT_FOUND");
      }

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

      const existing = await tx.userApplication.findFirst({
        where: {
          userId: profileId,
          recruitmentId: parsed.data.recruitmentId,
          isArchived: false,
        },
      });

      if (existing) {
        return tx.userApplication.update({
          where: { id: existing.id },
          data: {
            status: parsed.data.status,
            notes: parsed.data.notes ? sanitizeTextInput(parsed.data.notes) : existing.notes,
            applicationNumber: parsed.data.applicationNumber
              ? sanitizeTextInput(parsed.data.applicationNumber)
              : existing.applicationNumber,
          },
        });
      }

      return tx.userApplication.create({
        data: {
          userId: profileId,
          recruitmentId: parsed.data.recruitmentId,
          status: parsed.data.status,
          notes: parsed.data.notes ? sanitizeTextInput(parsed.data.notes) : null,
          applicationNumber: parsed.data.applicationNumber
            ? sanitizeTextInput(parsed.data.applicationNumber)
            : null,
        },
      });
    });

    return NextResponse.json(
      {
        apiVersion: "v1",
        userId: auth.userId,
        data: record,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "RECRUITMENT_NOT_FOUND") {
      return NextResponse.json({ error: "Recruitment not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to persist application" }, { status: 500 });
  }
}
