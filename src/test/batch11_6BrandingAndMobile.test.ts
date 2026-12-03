// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  isSafeBrandingAssetPathOrUrl,
  resolveBrandingAsset,
  VERIFIED_ORG_BRANDING_MAP,
} from "@/lib/branding";
import { getPrismaClient } from "@/lib/db/prisma";

describe("Batch 11.6 — Official Branding Registry & Asset Resolution", () => {
  it("prioritizes verified examination-specific logo over organisation logo", () => {
    const resolved = resolveBrandingAsset({
      organizationId: "org-ssc",
      organizationShortName: "SSC",
      organizationName: "Staff Selection Commission",
      examinationShortName: "SSC CGL",
      examinationName: "SSC Combined Graduate Level",
      examinationBranding: {
        logoType: "EXAMINATION_LOGO",
        assetPath: "/branding/exams/ssc-cgl.png",
        sourceUrl: "https://ssc.gov.in/cgl-logo.png",
        verificationStatus: "VERIFIED_OFFICIAL",
        altText: "SSC CGL Official Logo",
        isActive: true,
      },
    });
    expect(resolved.assetPath).toBe("/branding/exams/ssc-cgl.png");
    expect(resolved.isVerifiedOfficial).toBe(true);
    expect(resolved.inheritedFromOrg).toBe(false);
    expect(resolved.logoType).toBe("EXAMINATION_LOGO");
  });

  it("inherits verified organisation logo when examination has no specific logo", () => {
    const resolved = resolveBrandingAsset({
      organizationId: "org-ssc",
      organizationShortName: "SSC",
      organizationName: "Staff Selection Commission",
      examinationShortName: "SSC CGL",
      examinationName: "SSC Combined Graduate Level",
      examinationBranding: null,
    });
    expect(resolved.assetPath).toBe("/branding/orgs/ssc.webp");
    expect(resolved.isVerifiedOfficial).toBe(true);
    expect(resolved.inheritedFromOrg).toBe(true);
  });

  it("ignores unverified exam logo and falls back cleanly, and uses neutral placeholder for SOURCE_UNAVAILABLE", () => {
    const unverifiedExam = resolveBrandingAsset({
      organizationId: "org-kvs",
      organizationShortName: "KVS",
      organizationName: "Kendriya Vidyalaya Sangathan",
      examinationShortName: "KVS PRT",
      examinationBranding: {
        logoType: "EXAMINATION_LOGO",
        assetPath: "/branding/exams/fake.png",
        sourceUrl: null,
        verificationStatus: "PENDING_VERIFICATION",
        altText: "Unverified",
        isActive: true,
      },
    });
    expect(unverifiedExam.assetPath).toBeNull();
    expect(unverifiedExam.isVerifiedOfficial).toBe(false);
    expect(unverifiedExam.logoType).toBe("PLACEHOLDER");
    expect(unverifiedExam.verificationStatus).toBe("SOURCE_UNAVAILABLE");
  });

  it("enforces SSRF-safe asset paths and public HTTPS URLs", () => {
    expect(isSafeBrandingAssetPathOrUrl("/branding/orgs/ssc.webp")).toBe(true);
    expect(isSafeBrandingAssetPathOrUrl("https://ssc.gov.in/assets/sscLogo.webp")).toBe(true);
    expect(isSafeBrandingAssetPathOrUrl("http://ssc.gov.in/logo.png")).toBe(false);
    expect(isSafeBrandingAssetPathOrUrl("https://localhost/logo.png")).toBe(false);
    expect(isSafeBrandingAssetPathOrUrl("https://127.0.0.1/logo.png")).toBe(false);
    expect(isSafeBrandingAssetPathOrUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeBrandingAssetPathOrUrl("/branding/../etc/passwd")).toBe(false);
  });

  it("verifies all 11 seeded BrandingAsset records exist in PostgreSQL", async () => {
    const prisma = getPrismaClient();
    const assets = await prisma.brandingAsset.findMany({
      include: { organization: { select: { id: true, shortName: true, logoUrl: true } } },
    });
    expect(assets.length).toBeGreaterThanOrEqual(Object.keys(VERIFIED_ORG_BRANDING_MAP).length);
    const kvs = assets.find((a) => a.organizationId === "org-kvs");
    expect(kvs?.verificationStatus).toBe("SOURCE_UNAVAILABLE");
    expect(kvs?.assetPath).toBeNull();
    const ssc = assets.find((a) => a.organizationId === "org-ssc");
    expect(ssc?.verificationStatus).toBe("VERIFIED_OFFICIAL");
    expect(ssc?.assetPath).toBe("/branding/orgs/ssc.webp");
  });
});
