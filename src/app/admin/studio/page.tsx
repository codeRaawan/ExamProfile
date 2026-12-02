"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileJson, History, Layers } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { DrpeProfileBuilder } from "@/features/recruitment-profile/components/DrpeProfileBuilder";

function StudioMainContent() {
  const searchParams = useSearchParams();
  const cycleId = searchParams.get("cycle") ?? undefined;

  return (
    <StudioShell
      title="Recruitment Studio"
      subtitle="4-Area Workflow: Profile Content · Custom Sections · JSON · Preview & Publish"
    >
      <ClayCard className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#78849A]">
          <Layers className="h-4 w-4 text-[#7357D9]" />
          <span>
            Edit standard tabs, add custom tabs &amp; nested sections, edit JSON, preview, and publish to PostgreSQL.
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/studio/import">
            <ClayButton variant="secondary" size="sm">
              <FileJson className="h-3.5 w-3.5" /> 3-Mode JSON Import
            </ClayButton>
          </Link>
          <Link href="/admin/studio/templates">
            <ClayButton variant="secondary" size="sm">
              Templates
            </ClayButton>
          </Link>
          <Link href="/admin/studio/history">
            <ClayButton variant="secondary" size="sm">
              <History className="h-3.5 w-3.5" /> Import History
            </ClayButton>
          </Link>
        </div>
      </ClayCard>

      <DrpeProfileBuilder initialRecruitmentId={cycleId} />
    </StudioShell>
  );
}

export default function StudioOverviewPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-[#78849A]">Loading Recruitment Studio...</div>}>
      <StudioMainContent />
    </Suspense>
  );
}
