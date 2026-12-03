export type BrandingVerificationStatusType =
  | "VERIFIED_OFFICIAL"
  | "PENDING_VERIFICATION"
  | "SOURCE_UNAVAILABLE"
  | "REJECTED";

export type BrandingLogoTypeValue =
  | "ORGANISATION_LOGO"
  | "EXAMINATION_LOGO"
  | "OFFICIAL_EMBLEM"
  | "PLACEHOLDER";

export interface BrandingAssetRecord {
  id?: string;
  organizationId?: string | null;
  examinationId?: string | null;
  logoType: BrandingLogoTypeValue;
  assetPath: string | null;
  sourceUrl: string | null;
  verificationStatus: BrandingVerificationStatusType;
  lastVerifiedAt?: string | null;
  altText: string;
  width?: number | null;
  height?: number | null;
  mimeType?: string | null;
  isActive?: boolean;
}

export interface ResolvedBranding {
  assetPath: string | null;
  altText: string;
  shortLabel: string;
  logoType: BrandingLogoTypeValue;
  verificationStatus: BrandingVerificationStatusType;
  isVerifiedOfficial: boolean;
  inheritedFromOrg: boolean;
  sourceUrl: string | null;
}

/**
 * Verified local branding registry for the 11 seeded organisations.
 * KVS is explicitly marked SOURCE_UNAVAILABLE and uses a neutral placeholder.
 */
export const VERIFIED_ORG_BRANDING_MAP: Record<string, BrandingAssetRecord> = {
  "org-ssc": {
    organizationId: "org-ssc",
    logoType: "ORGANISATION_LOGO",
    assetPath: "/branding/orgs/ssc.webp",
    sourceUrl: "https://ssc.gov.in/assets/sscLogo.webp",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Staff Selection Commission (SSC) Official Logo",
    mimeType: "image/webp",
    isActive: true,
  },
  "org-upsc": {
    organizationId: "org-upsc",
    logoType: "ORGANISATION_LOGO",
    assetPath: "/branding/orgs/upsc.png",
    sourceUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/Union_Public_Service_Commission_Logo.png",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Union Public Service Commission (UPSC) Official Logo",
    mimeType: "image/png",
    isActive: true,
  },
  "org-ibps": {
    organizationId: "org-ibps",
    logoType: "ORGANISATION_LOGO",
    assetPath: "/branding/orgs/ibps.png",
    sourceUrl: "https://www.ibps.in/wp-content/uploads/logo-2.png",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Institute of Banking Personnel Selection (IBPS) Official Logo",
    mimeType: "image/png",
    isActive: true,
  },
  "org-sbi": {
    organizationId: "org-sbi",
    logoType: "ORGANISATION_LOGO",
    assetPath: "/branding/orgs/sbi.svg",
    sourceUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/State_Bank_of_India.svg",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "State Bank of India (SBI) Official Logo",
    mimeType: "image/svg+xml",
    isActive: true,
  },
  "org-rrb": {
    organizationId: "org-rrb",
    logoType: "OFFICIAL_EMBLEM",
    assetPath: "/branding/orgs/rrb.svg",
    sourceUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/Indian_Railways_Suburban_Railway_Logo.svg",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Railway Recruitment Board / Indian Railways Official Emblem",
    mimeType: "image/svg+xml",
    isActive: true,
  },
  "org-bpsc": {
    organizationId: "org-bpsc",
    logoType: "ORGANISATION_LOGO",
    assetPath: "/branding/orgs/bpsc.png",
    sourceUrl: "https://onlinebpsc.bihar.gov.in/resources/images/logo.png",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Bihar Public Service Commission (BPSC) Official Logo",
    mimeType: "image/png",
    isActive: true,
  },
  "org-bssc": {
    organizationId: "org-bssc",
    logoType: "OFFICIAL_EMBLEM",
    assetPath: "/branding/orgs/bssc.svg",
    sourceUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/Seal_of_Bihar.svg",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Bihar Staff Selection Commission (BSSC) State Emblem",
    mimeType: "image/svg+xml",
    isActive: true,
  },
  "org-csbc": {
    organizationId: "org-csbc",
    logoType: "OFFICIAL_EMBLEM",
    assetPath: "/branding/orgs/csbc.svg",
    sourceUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/Seal_of_Bihar.svg",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Central Selection Board of Constable (Bihar Police) State Emblem",
    mimeType: "image/svg+xml",
    isActive: true,
  },
  "org-uppsc": {
    organizationId: "org-uppsc",
    logoType: "OFFICIAL_EMBLEM",
    assetPath: "/branding/orgs/uppsc.png",
    sourceUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/Seal_of_Uttar_Pradesh.png",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "Uttar Pradesh Public Service Commission (UPPSC) Official State Seal",
    mimeType: "image/png",
    isActive: true,
  },
  "org-ntpc": {
    organizationId: "org-ntpc",
    logoType: "ORGANISATION_LOGO",
    assetPath: "/branding/orgs/ntpc-psu.svg",
    sourceUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/NTPC_Logo.svg",
    verificationStatus: "VERIFIED_OFFICIAL",
    lastVerifiedAt: "2026-12-03",
    altText: "NTPC Limited Official Logo",
    mimeType: "image/svg+xml",
    isActive: true,
  },
  "org-kvs": {
    organizationId: "org-kvs",
    logoType: "PLACEHOLDER",
    assetPath: null,
    sourceUrl: "https://kvsangathan.nic.in",
    verificationStatus: "SOURCE_UNAVAILABLE",
    lastVerifiedAt: "2026-12-03",
    altText: "Kendriya Vidyalaya Sangathan (KVS) — Official asset unavailable",
    mimeType: null,
    isActive: true,
  },
};

export function resolveBrandingAsset(params: {
  organizationId?: string | null;
  organizationShortName?: string | null;
  organizationName?: string | null;
  organizationLogoUrl?: string | null;
  organizationBranding?: BrandingAssetRecord | null;
  examinationShortName?: string | null;
  examinationName?: string | null;
  examinationBranding?: BrandingAssetRecord | null;
}): ResolvedBranding {
  const shortLabel =
    params.examinationShortName || params.organizationShortName || "EP";
  const fallbackAlt =
    params.examinationName || params.organizationName || shortLabel;

  // 1. Verified examination-specific logo takes priority
  const examAsset = params.examinationBranding;
  if (
    examAsset &&
    examAsset.isActive !== false &&
    examAsset.assetPath &&
    examAsset.verificationStatus === "VERIFIED_OFFICIAL"
  ) {
    return {
      assetPath: examAsset.assetPath,
      altText: examAsset.altText || `${fallbackAlt} Logo`,
      shortLabel,
      logoType: examAsset.logoType,
      verificationStatus: examAsset.verificationStatus,
      isVerifiedOfficial: true,
      inheritedFromOrg: false,
      sourceUrl: examAsset.sourceUrl,
    };
  }

  // 2. Otherwise, verified organisation logo (DB record -> static verified registry -> org.logoUrl)
  const orgAsset =
    params.organizationBranding ??
    (params.organizationId ? VERIFIED_ORG_BRANDING_MAP[params.organizationId] ?? null : null);

  if (
    orgAsset &&
    orgAsset.isActive !== false &&
    orgAsset.assetPath &&
    orgAsset.verificationStatus === "VERIFIED_OFFICIAL"
  ) {
    return {
      assetPath: orgAsset.assetPath,
      altText: orgAsset.altText || `${params.organizationName || shortLabel} Logo`,
      shortLabel,
      logoType: orgAsset.logoType,
      verificationStatus: orgAsset.verificationStatus,
      isVerifiedOfficial: true,
      inheritedFromOrg: true,
      sourceUrl: orgAsset.sourceUrl,
    };
  }

  if (params.organizationLogoUrl && params.organizationLogoUrl.startsWith("/branding/")) {
    return {
      assetPath: params.organizationLogoUrl,
      altText: `${params.organizationName || shortLabel} Logo`,
      shortLabel,
      logoType: "ORGANISATION_LOGO",
      verificationStatus: "VERIFIED_OFFICIAL",
      isVerifiedOfficial: true,
      inheritedFromOrg: true,
      sourceUrl: null,
    };
  }

  // 3. Neutral placeholder (never fabricated, never marked official)
  return {
    assetPath: null,
    altText: `${fallbackAlt} — Official logo unavailable`,
    shortLabel,
    logoType: "PLACEHOLDER",
    verificationStatus:
      orgAsset?.verificationStatus ??
      examAsset?.verificationStatus ??
      "SOURCE_UNAVAILABLE",
    isVerifiedOfficial: false,
    inheritedFromOrg: true,
    sourceUrl: orgAsset?.sourceUrl ?? examAsset?.sourceUrl ?? null,
  };
}

export const ALLOWED_BRANDING_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

export const MAX_BRANDING_FILE_BYTES = 1024 * 1024; // 1 MB

export function isSafeBrandingAssetPathOrUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/branding/")) {
    return !trimmed.includes("..") && !trimmed.includes("\\");
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
