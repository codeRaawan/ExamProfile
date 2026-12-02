import { NextRequest, NextResponse } from "next/server";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { reactivateExamination, getExaminationById } from "@/lib/db/repositories";

export async function POST(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAdmin();
    const { id } = await context.params;
    const existing = await getExaminationById(id);
    if (!existing) {
      return NextResponse.json({ error: "Examination not found." }, { status: 404 });
    }
    if (
      !hasPermission(user, "EXAMINATION_MANAGE", {
        organizationId: existing.organizationId,
        examinationId: existing.id,
      })
    ) {
      return NextResponse.json({ error: "Forbidden for this examination." }, { status: 403 });
    }
    const examination = await reactivateExamination(id, {
      actorId: user.id,
      actorRole: user.role,
    });
    return NextResponse.json({ examination });
  } catch (err) {
    return handleApiError(err, "Failed to reactivate examination.");
  }
}
