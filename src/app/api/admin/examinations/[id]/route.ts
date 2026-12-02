import { NextRequest, NextResponse } from "next/server";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import {
  findDuplicateExaminations,
  getExaminationById,
  updateExamination,
} from "@/lib/db/repositories";
import { examinationUpdateSchema } from "@/lib/validators/organisationExamination";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAdmin();
    const { id } = await context.params;
    const exam = await getExaminationById(id);
    if (!exam) {
      return NextResponse.json({ error: "Examination not found." }, { status: 404 });
    }

    if (
      user.role !== "SUPER_ADMIN" &&
      !hasPermission(user, "EXAMINATION_READ", {
        organizationId: exam.organizationId,
        examinationId: exam.id,
      }) &&
      !hasPermission(user, "EXAMINATION_MANAGE", {
        organizationId: exam.organizationId,
        examinationId: exam.id,
      })
    ) {
      return NextResponse.json({ error: "Forbidden for this examination." }, { status: 403 });
    }

    return NextResponse.json({ examination: exam });
  } catch (err) {
    return handleApiError(err, "Failed to fetch examination.");
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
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
      }) &&
      !hasPermission(user, "ORGANISATION_MANAGE", {
        organizationId: existing.organizationId,
      })
    ) {
      return NextResponse.json(
        { error: "You do not have permission to edit this examination." },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = examinationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid examination update." },
        { status: 400 }
      );
    }

    if (parsed.data.slug) {
      const dups = await findDuplicateExaminations({ slug: parsed.data.slug, excludeId: id });
      if (dups.length > 0) {
        return NextResponse.json(
          { error: `Examination slug "${parsed.data.slug}" is already in use.`, duplicates: dups },
          { status: 409 }
        );
      }
    }

    const { confirmParentReassignment, ...updateFields } = parsed.data;
    const updated = await updateExamination(
      id,
      updateFields,
      { actorId: user.id, actorRole: user.role },
      { confirmParentReassignment }
    );
    return NextResponse.json({ examination: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update examination.");
  }
}
