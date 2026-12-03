import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPrismaClient } from "@/lib/db/prisma";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";

const patchSingleSchema = z.object({
  isRead: z.boolean().default(true),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const limited = withRateLimit(req, 60);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = patchSingleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const prisma = getPrismaClient();
  const existing = await prisma.candidateNotification.findFirst({
    where: { id, userId: auth.userId },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Notification not found." }, { status: 404 });
  }

  const updated = await prisma.candidateNotification.update({
    where: { id: existing.id },
    data: {
      isRead: parsed.data.isRead,
      readAt: parsed.data.isRead ? new Date() : null,
    },
  });

  return NextResponse.json({
    id: updated.id,
    isRead: updated.isRead,
    readAt: updated.readAt?.toISOString() ?? null,
  });
}
