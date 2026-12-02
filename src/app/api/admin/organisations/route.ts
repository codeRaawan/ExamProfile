import { NextRequest, NextResponse } from "next/server";
import { VerificationStatus } from "@prisma/client";
import { canManageOrganisation, hasPermission, requireAdmin, requirePermission } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import {
  createOrganisation,
  findDuplicateOrganisations,
  listOrganisations,
} from "@/lib/db/repositories";
import { organisationCreateSchema } from "@/lib/validators/organisationExamination";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAdmin();
    if (
      user.role !== "SUPER_ADMIN" &&
      !hasPermission(user, "ORGANISATION_READ") &&
      !hasPermission(user, "ORGANISATION_MANAGE")
    ) {
      // Scoped admins may still have org-scoped ORGANISATION_READ / ORGANISATION_MANAGE
      const hasAnyOrgGrant = user.permissions.some(
        (p) => p.permission === "ORGANISATION_READ" || p.permission === "ORGANISATION_MANAGE"
      );
      if (!hasAnyOrgGrant) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const sp = req.nextUrl.searchParams;
    const result = await listOrganisations({
      search: sp.get("search") ?? undefined,
      type: sp.get("type") ?? undefined,
      status: (sp.get("status") as "active" | "inactive" | "archived" | "all") ?? "active",
      verificationStatus: (sp.get("verificationStatus") as VerificationStatus) ?? undefined,
      sortBy: (sp.get("sortBy") as "name" | "createdAt" | "updatedAt" | "examinationCount") ?? "name",
      sortOrder: (sp.get("sortOrder") as "asc" | "desc") ?? "asc",
      page: Number(sp.get("page") ?? 1) || 1,
      pageSize: Number(sp.get("pageSize") ?? 20) || 20,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err, "Failed to list organisations.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("ORGANISATION_MANAGE");
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = organisationCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid organisation details." },
        { status: 400 }
      );
    }

    const duplicates = await findDuplicateOrganisations({
      name: parsed.data.name,
      slug: parsed.data.slug,
      website: parsed.data.website,
    });
    if (duplicates.length > 0 && !(body as { ignoreDuplicateWarning?: boolean })?.ignoreDuplicateWarning) {
      const exactSlug = duplicates.some((d) => d.slug === parsed.data.slug);
      return NextResponse.json(
        {
          error: exactSlug
            ? `Organisation slug "${parsed.data.slug}" already exists.`
            : "Potential duplicate organisation detected.",
          duplicates,
        },
        { status: 409 }
      );
    }

    // Ensure non-super-admins cannot create if they lack global ORGANISATION_MANAGE
    if (user.role !== "SUPER_ADMIN" && !canManageOrganisation(user, "__global__")) {
      return NextResponse.json(
        { error: "Creating a new organisation requires global ORGANISATION_MANAGE or SUPER_ADMIN." },
        { status: 403 }
      );
    }

    const created = await createOrganisation(parsed.data, {
      actorId: user.id,
      actorRole: user.role,
    });
    return NextResponse.json({ organisation: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create organisation.");
  }
}
