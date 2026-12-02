import { NextRequest, NextResponse } from "next/server";
import { canManageOrganisation, hasPermission, requireAdmin, requireSuperAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import {
  findDuplicateOrganisations,
  getOrganisationById,
  safeDeleteOrganisation,
  updateOrganisation,
} from "@/lib/db/repositories";
import { organisationUpdateSchema } from "@/lib/validators/organisationExamination";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAdmin();
    const { id } = await context.params;

    if (
      user.role !== "SUPER_ADMIN" &&
      !hasPermission(user, "ORGANISATION_READ", { organizationId: id }) &&
      !hasPermission(user, "ORGANISATION_MANAGE", { organizationId: id })
    ) {
      return NextResponse.json({ error: "Forbidden for this organisation." }, { status: 403 });
    }

    const org = await getOrganisationById(id);
    if (!org) {
      return NextResponse.json({ error: "Organisation not found." }, { status: 404 });
    }
    return NextResponse.json({ organisation: org });
  } catch (err) {
    return handleApiError(err, "Failed to fetch organisation.");
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAdmin();
    const { id } = await context.params;

    if (!canManageOrganisation(user, id)) {
      return NextResponse.json(
        { error: "You do not have permission to manage this organisation." },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = organisationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid organisation update." },
        { status: 400 }
      );
    }

    if (parsed.data.slug) {
      const dups = await findDuplicateOrganisations({ slug: parsed.data.slug, excludeId: id });
      if (dups.length > 0) {
        return NextResponse.json(
          { error: `Organisation slug "${parsed.data.slug}" is already in use.`, duplicates: dups },
          { status: 409 }
        );
      }
    }

    const updated = await updateOrganisation(id, parsed.data, {
      actorId: user.id,
      actorRole: user.role,
    });
    return NextResponse.json({ organisation: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update organisation.");
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireSuperAdmin();
    const { id } = await context.params;
    const deleted = await safeDeleteOrganisation(id, {
      actorId: user.id,
      actorRole: user.role,
    });
    return NextResponse.json({ ok: true, deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err, "Failed to delete organisation.");
  }
}
