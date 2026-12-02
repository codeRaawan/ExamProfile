import { NextRequest, NextResponse } from "next/server";
import { RecruitmentCategory, VerificationStatus } from "@prisma/client";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import {
  createExamination,
  findDuplicateExaminations,
  listExaminationsPaginated,
} from "@/lib/db/repositories";
import { examinationCreateSchema } from "@/lib/validators/organisationExamination";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAdmin();
    if (
      user.role !== "SUPER_ADMIN" &&
      !user.permissions.some(
        (p) => p.permission === "EXAMINATION_READ" || p.permission === "EXAMINATION_MANAGE"
      )
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const sp = req.nextUrl.searchParams;
    const result = await listExaminationsPaginated({
      search: sp.get("search") ?? undefined,
      organizationId: sp.get("organizationId") ?? undefined,
      category: (sp.get("category") as RecruitmentCategory) ?? undefined,
      status: (sp.get("status") as "active" | "inactive" | "archived" | "all") ?? "active",
      verificationStatus: (sp.get("verificationStatus") as VerificationStatus) ?? undefined,
      sortBy: (sp.get("sortBy") as "name" | "organization" | "updatedAt") ?? "name",
      sortOrder: (sp.get("sortOrder") as "asc" | "desc") ?? "asc",
      page: Number(sp.get("page") ?? 1) || 1,
      pageSize: Number(sp.get("pageSize") ?? 20) || 20,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err, "Failed to list examinations.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = examinationCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid examination details." },
        { status: 400 }
      );
    }

    // Enforce resource-scoped permission on the target parent organisation
    if (
      !hasPermission(user, "EXAMINATION_MANAGE", { organizationId: parsed.data.organizationId }) &&
      !hasPermission(user, "ORGANISATION_MANAGE", { organizationId: parsed.data.organizationId })
    ) {
      return NextResponse.json(
        { error: "You are not authorized to create examinations under this organisation." },
        { status: 403 }
      );
    }

    const duplicates = await findDuplicateExaminations({
      organizationId: parsed.data.organizationId,
      name: parsed.data.name,
      slug: parsed.data.slug,
    });
    if (duplicates.length > 0 && !(body as { ignoreDuplicateWarning?: boolean })?.ignoreDuplicateWarning) {
      const exactSlug = duplicates.some((d) => d.slug === parsed.data.slug);
      return NextResponse.json(
        {
          error: exactSlug
            ? `Examination slug "${parsed.data.slug}" already exists.`
            : "Potential duplicate examination detected under this organisation.",
          duplicates,
        },
        { status: 409 }
      );
    }

    const created = await createExamination(parsed.data, {
      actorId: user.id,
      actorRole: user.role,
    });
    return NextResponse.json({ examination: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create examination.");
  }
}
