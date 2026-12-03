import { PrismaClient } from "@prisma/client";
import { VERIFIED_ORG_BRANDING_MAP } from "../src/lib/branding";

const prisma = new PrismaClient();

async function main() {
  for (const [orgId, record] of Object.entries(VERIFIED_ORG_BRANDING_MAP)) {
    const org = await prisma.organization.findUnique({ where: { id: orgId } });
    if (!org) continue;

    await prisma.brandingAsset.upsert({
      where: { organizationId: orgId },
      create: {
        organizationId: orgId,
        logoType: record.logoType,
        assetPath: record.assetPath,
        sourceUrl: record.sourceUrl,
        verificationStatus: record.verificationStatus,
        lastVerifiedAt: record.lastVerifiedAt ? new Date(record.lastVerifiedAt) : null,
        altText: record.altText,
        mimeType: record.mimeType ?? null,
        isActive: true,
        updatedBy: "batch11_6_seed",
      },
      update: {
        logoType: record.logoType,
        assetPath: record.assetPath,
        sourceUrl: record.sourceUrl,
        verificationStatus: record.verificationStatus,
        lastVerifiedAt: record.lastVerifiedAt ? new Date(record.lastVerifiedAt) : null,
        altText: record.altText,
        mimeType: record.mimeType ?? null,
        isActive: true,
      },
    });

    await prisma.organization.update({
      where: { id: orgId },
      data: {
        logoUrl: record.assetPath,
      },
    });
  }
  const count = await prisma.brandingAsset.count();
  console.log("Seeded BrandingAsset rows:", count);
}

main().finally(() => prisma.$disconnect());
