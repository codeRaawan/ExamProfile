"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ResolvedBranding, resolveBrandingAsset, BrandingAssetRecord } from "@/lib/branding";

export interface BrandLogoProps {
  organizationId?: string | null;
  organizationShortName?: string | null;
  organizationName?: string | null;
  organizationLogoUrl?: string | null;
  organizationBranding?: BrandingAssetRecord | null;
  examinationShortName?: string | null;
  examinationName?: string | null;
  examinationBranding?: BrandingAssetRecord | null;
  size?: "xs" | "sm" | "md" | "lg";
  showVerifiedBadge?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  xs: "h-7 w-7 rounded-[9px] p-1 text-[10px]",
  sm: "h-10 w-10 rounded-[12px] p-1.5 text-xs",
  md: "h-12 w-12 rounded-[14px] p-1.5 text-xs",
  lg: "h-16 w-16 rounded-[18px] p-2 text-sm",
};

export function BrandLogo({
  organizationId,
  organizationShortName,
  organizationName,
  organizationLogoUrl,
  organizationBranding,
  examinationShortName,
  examinationName,
  examinationBranding,
  size = "md",
  showVerifiedBadge = false,
  className = "",
}: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  const resolved: ResolvedBranding = resolveBrandingAsset({
    organizationId,
    organizationShortName,
    organizationName,
    organizationLogoUrl,
    organizationBranding,
    examinationShortName,
    examinationName,
    examinationBranding,
  });

  const showImage = Boolean(resolved.assetPath) && !imgError;
  const initials = (resolved.shortLabel || "EP").slice(0, 4).toUpperCase();

  return (
    <div className={`relative inline-flex shrink-0 items-center justify-center ${className}`}>
      <div
        className={`${SIZE_CLASSES[size]} bg-white border border-[#E8EBF3] shadow-xs flex items-center justify-center overflow-hidden`}
        title={resolved.altText}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolved.assetPath!}
            alt={resolved.altText}
            onError={() => setImgError(true)}
            loading="lazy"
            className="w-full h-full object-contain"
          />
        ) : (
          <span
            aria-label={resolved.altText}
            className="font-extrabold tracking-tight text-[#142B50] text-center leading-none select-none"
          >
            {initials}
          </span>
        )}
      </div>

      {showVerifiedBadge && showImage && resolved.isVerifiedOfficial && (
        <span
          title="Verified Official Branding"
          className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-[#179469] text-white flex items-center justify-center ring-2 ring-white"
        >
          <ShieldCheck className="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );
}
