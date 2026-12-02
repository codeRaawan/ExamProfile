"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";

interface DrpeMetrics {
  totalRecruitments: number;
  totalProfiles: number;
  publishedProfiles: number;
  draftProfiles: number;
  pendingReviewProfiles: number;
  correctionProfiles: number;
  totalImports: number;
  failedImports: number;
}

export function DrpeOverviewWidget() {
  const [metrics, setMetrics] = useState<DrpeMetrics | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/drpe/overview")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (active && data?.metrics) setMetrics(data.metrics);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!metrics) return null;

  return (
    <ClayCard className="p-4 space-y-3 border-[#7357D9]/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-[#142B50]">
            Dynamic Recruitment Profile Engine (PostgreSQL)
          </h2>
          <p className="text-[11px] text-[#78849A]">
            Live operational metrics from RecruitmentProfileConfiguration &amp; ImportJob
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/studio/editor">
            <ClayButton size="sm" variant="secondary">Open Profile Builder</ClayButton>
          </Link>
          <Link href="/admin/studio/import">
            <ClayButton size="sm" variant="secondary">JSON Import</ClayButton>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
        {[
          ["Cycles", metrics.totalRecruitments, "text-[#142B50]"],
          ["DRPE Profiles", metrics.totalProfiles, "text-[#7357D9]"],
          ["Published", metrics.publishedProfiles, "text-[#239B76]"],
          ["Drafts", metrics.draftProfiles, "text-[#E6A23C]"],
          ["Pending Verify", metrics.pendingReviewProfiles, "text-[#7357D9]"],
          ["Corrections", metrics.correctionProfiles, "text-[#DB5262]"],
          ["Total Imports", metrics.totalImports, "text-[#142B50]"],
          ["Failed Imports", metrics.failedImports, "text-[#DB5262]"],
        ].map(([label, val, cls]) => (
          <div key={String(label)} className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-[10px] text-[#78849A] block">{String(label)}</span>
            <span className={`text-lg font-extrabold ${String(cls)}`}>{String(val)}</span>
          </div>
        ))}
      </div>
    </ClayCard>
  );
}
