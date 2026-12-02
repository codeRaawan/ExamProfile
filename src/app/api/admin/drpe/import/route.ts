import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient } from "@/lib/db/prisma";
import { importDrpeJson } from "@/lib/db/repositories";

const importRequestSchema = z.object({
  recruitmentId: z.string().min(1),
  mode: z.enum([
    "CREATE",
    "UPDATE",
    "PARTIAL_UPDATE",
    "REPLACE_SELECTED_SECTION",
    "ADD_TAB",
    "UPDATE_TAB",
    "DELETE_TAB",
    "CLONE_AND_IMPORT",
  ]),
  payload: z.unknown(),
  targetTabId: z.string().optional(),
  targetSectionId: z.string().optional(),
  confirmDestructive: z.boolean().optional(),
  filename: z.string().max(180).optional(),
  dryRun: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await req.json();
    const parsed = importRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid import payload." },
        { status: 400 }
      );
    }

    const prisma = getPrismaClient();
    const rec = await prisma.recruitment.findUnique({
      where: { id: parsed.data.recruitmentId },
      select: {
        id: true,
        examinationId: true,
        examination: { select: { organizationId: true } },
      },
    });
    if (!rec) {
      return NextResponse.json({ error: "Target recruitment cycle not found." }, { status: 404 });
    }

    const scope = {
      organizationId: rec.examination.organizationId,
      examinationId: rec.examinationId,
    };
    if (!hasPermission(user, "IMPORT_MANAGE", scope) && !hasPermission(user, "RECRUITMENT_MANAGE", scope)) {
      return NextResponse.json(
        { error: "Forbidden: IMPORT_MANAGE permission required for this organisation." },
        { status: 403 }
      );
    }

    const result = await importDrpeJson({
      ...parsed.data,
      actor: { actorId: user.id, actorRole: user.role },
    });

    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err, "Failed to process DRPE JSON import.");
  }
}
