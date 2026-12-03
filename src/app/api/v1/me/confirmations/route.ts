import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPrismaClient } from "@/lib/db/prisma";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";
import { sanitizeTextInput } from "@/lib/security";

const confirmationSchema = z.object({
  recruitmentId: z.string().trim().min(1).max(100),
  eventId: z.string().trim().min(1).max(120),
  response: z.string().trim().min(1).max(200),
  mappedApplicationStatus: z.string().trim().max(60).optional(),
});

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const prisma = getPrismaClient();
  const rows = await prisma.studentConfirmationResponse.findMany({
    where: { userId: auth.userId },
    orderBy: { responseTimestamp: "desc" },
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

  const parsed = confirmationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "recruitmentId, eventId, and response are required" },
      { status: 400 }
    );
  }

  const prisma = getPrismaClient();
  try {
    const saved = await prisma.$transaction(async (tx) => {
      const created = await tx.studentConfirmationResponse.create({
        data: {
          userId: auth.userId,
          recruitmentId: sanitizeTextInput(parsed.data.recruitmentId),
          eventId: sanitizeTextInput(parsed.data.eventId),
          response: sanitizeTextInput(parsed.data.response),
          mappedApplicationStatus: parsed.data.mappedApplicationStatus
            ? sanitizeTextInput(parsed.data.mappedApplicationStatus)
            : null,
        },
      });

      await tx.userApplication.updateMany({
        where: {
          userId: auth.userId,
          recruitmentId: parsed.data.recruitmentId,
          isArchived: false,
        },
        data: {
          lastConfirmationAt: created.responseTimestamp,
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        apiVersion: "v1",
        recorded: true,
        data: saved,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to record confirmation" }, { status: 500 });
  }
}
