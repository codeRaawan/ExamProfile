import { NextRequest, NextResponse } from "next/server";
import { canManageOrganisation, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { reactivateOrganisation } from "@/lib/db/repositories";

export async function POST(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAdmin();
    const { id } = await context.params;
    if (!canManageOrganisation(user, id)) {
      return NextResponse.json({ error: "Forbidden for this organisation." }, { status: 403 });
    }
    const organisation = await reactivateOrganisation(id, {
      actorId: user.id,
      actorRole: user.role,
    });
    return NextResponse.json({ organisation });
  } catch (err) {
    return handleApiError(err, "Failed to reactivate organisation.");
  }
}
