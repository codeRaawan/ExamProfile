import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { getDrpeSystemSettings } from "@/lib/db/repositories";
import { APPROVED_COMPONENT_TYPES } from "@/features/recruitment-profile/schemas/drpeSchema";

const settingsUpdateSchema = z.object({
  defaultSchemaVersion: z.enum(["1.0.0"]).optional(),
  maxPayloadBytes: z.number().int().min(16384).max(2_097_152).optional(),
  maxNestingDepth: z.number().int().min(1).max(6).optional(),
  maxTabs: z.number().int().min(1).max(40).optional(),
  maxSectionsPerTab: z.number().int().min(1).max(60).optional(),
  maxComponentsPerSection: z.number().int().min(1).max(50).optional(),
  maxTableRows: z.number().int().min(10).max(2000).optional(),
  allowedComponents: z.array(z.enum(APPROVED_COMPONENT_TYPES)).min(1).optional(),
  requireVerificationBeforePublish: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getDrpeSystemSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err, "Failed to fetch DRPE settings.");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requireSuperAdmin();
    const body = await req.json();
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid settings." }, { status: 400 });
    }

    await getDrpeSystemSettings();
    const updated = await withDatabaseTransaction(async (tx) => {
      const s = await tx.drpeSystemSettings.update({
        where: { id: "default" },
        data: { ...parsed.data, updatedBy: actor.id },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorRole: actor.role,
          action: "DRPE_SYSTEM_SETTINGS_UPDATED",
          entityType: "DrpeSystemSettings",
          entityId: "default",
          detail: "Updated DRPE system limits and publication requirements.",
        },
      });
      return s;
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update DRPE settings.");
  }
}
