import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAdmin } from "@/lib/auth";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { isSafeBrandingAssetPathOrUrl } from "@/lib/branding";
import { sanitizeTextInput } from "@/lib/security";

const upsertBrandingSchema = z.object({
  entityType: z.enum(["ORGANIZATION", "EXAMINATION"]),
  entityId: z.string().min(1),
  logoType: z.enum([
    "ORGANISATION_LOGO",
    "EXAMINATION_LOGO",
    "OFFICIAL_EMBLEM",
    "PLACEHOLDER",
  ]),
  assetPath: z.string().trim().max(500).optional().nullable(),
  sourceUrl: z.string().trim().max(500).optional().nullable(),
  verificationStatus: z.enum([
    "VERIFIED_OFFICIAL",
    "PENDING_VERIFICATION",
    "SOURCE_UNAVAILABLE",
    "REJECTED",
  ]),
  altText: z.string().trim().min(2).max(200),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const prisma = getPrismaClient();

    const [organizations, examinations] = await Promise.all([
      prisma.organization.findMany({
        orderBy: { shortName: "asc" },
        select: {
          id: true,
          slug: true,
          shortName: true,
          name: true,
          website: true,
          logoUrl: true,
          brandingAsset: true,
          _count: { select: { examinations: true } },
        },
      }),
      prisma.examination.findMany({
        orderBy: { shortName: "asc" },
        select: {
          id: true,
          slug: true,
          shortName: true,
          name: true,
          organizationId: true,
          organization: {
            select: {
              id: true,
              shortName: true,
              name: true,
              logoUrl: true,
              brandingAsset: true,
            },
          },
          brandingAsset: true,
          _count: { select: { recruitments: true } },
        },
      }),
    ]);

    return NextResponse.json({ organizations, examinations });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load branding registry." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = upsertBrandingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid branding payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.assetPath && !isSafeBrandingAssetPathOrUrl(d.assetPath)) {
      return NextResponse.json(
        { error: "Asset path must be a safe local /branding/ path or public HTTPS URL." },
        { status: 400 }
      );
    }
    if (d.sourceUrl && !isSafeBrandingAssetPathOrUrl(d.sourceUrl)) {
      return NextResponse.json(
        { error: "Source URL must be a valid public HTTPS URL." },
        { status: 400 }
      );
    }

    const updated = await withDatabaseTransaction(async (tx) => {
      const verifiedAt =
        d.verificationStatus === "VERIFIED_OFFICIAL" ? new Date() : null;

      if (d.entityType === "ORGANIZATION") {
        const org = await tx.organization.findUnique({ where: { id: d.entityId } });
        if (!org) throw new Error("Organization not found.");

        const asset = await tx.brandingAsset.upsert({
          where: { organizationId: org.id },
          create: {
            organizationId: org.id,
            logoType: d.logoType,
            assetPath: d.assetPath || null,
            sourceUrl: d.sourceUrl || null,
            verificationStatus: d.verificationStatus,
            lastVerifiedAt: verifiedAt,
            altText: sanitizeTextInput(d.altText),
            isActive: d.isActive,
            updatedBy: admin.email,
          },
          update: {
            logoType: d.logoType,
            assetPath: d.assetPath || null,
            sourceUrl: d.sourceUrl || null,
            verificationStatus: d.verificationStatus,
            lastVerifiedAt: verifiedAt,
            altText: sanitizeTextInput(d.altText),
            isActive: d.isActive,
            updatedBy: admin.email,
          },
        });

        await tx.organization.update({
          where: { id: org.id },
          data: {
            logoUrl: d.isActive ? d.assetPath || null : null,
            updatedBy: admin.email,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            actorRole: admin.role,
            action: "BRANDING_UPDATED",
            entityType: "ORGANIZATION",
            entityId: org.id,
            detail: `Updated branding for ${org.shortName} (${d.verificationStatus})`,
          },
        });

        return asset;
      } else {
        const exam = await tx.examination.findUnique({ where: { id: d.entityId } });
        if (!exam) throw new Error("Examination not found.");

        const asset = await tx.brandingAsset.upsert({
          where: { examinationId: exam.id },
          create: {
            examinationId: exam.id,
            logoType: d.logoType,
            assetPath: d.assetPath || null,
            sourceUrl: d.sourceUrl || null,
            verificationStatus: d.verificationStatus,
            lastVerifiedAt: verifiedAt,
            altText: sanitizeTextInput(d.altText),
            isActive: d.isActive,
            updatedBy: admin.email,
          },
          update: {
            logoType: d.logoType,
            assetPath: d.assetPath || null,
            sourceUrl: d.sourceUrl || null,
            verificationStatus: d.verificationStatus,
            lastVerifiedAt: verifiedAt,
            altText: sanitizeTextInput(d.altText),
            isActive: d.isActive,
            updatedBy: admin.email,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            actorRole: admin.role,
            action: "BRANDING_UPDATED",
            entityType: "EXAMINATION",
            entityId: exam.id,
            detail: `Updated branding for ${exam.shortName} (${d.verificationStatus})`,
          },
        });

        return asset;
      }
    });

    return NextResponse.json({ asset: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update branding." },
      { status: 400 }
    );
  }
}
