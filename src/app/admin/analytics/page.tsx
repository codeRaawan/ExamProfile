"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { DrpeOverviewWidget } from "@/features/recruitment-profile/components/DrpeOverviewWidget";

interface RecentProfile {
  id: string;
  recruitmentId: string;
  workflowStatus: string;
  updatedAt: string;
  recruitment: { title: string; slug: string; year: number };
}

export default function AdminAnalyticsPage() {
  const [recent, setRecent] = useState<RecentProfile[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/drpe/overview")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.recentlyUpdatedProfiles)) {
          setRecent(data.recentlyUpdatedProfiles);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminShell
      title="Admin · Analytics"
      subtitle="PostgreSQL DRPE profile coverage, import health, and recently updated profiles"
    >
      <DrpeOverviewWidget />

      <ClayCard className="space-y-3">
        <h2 className="text-sm font-extrabold text-[#142B50]">Recently Updated Recruitment Profiles</h2>
        {recent.length === 0 ? (
          <p className="text-xs text-[#78849A]">No DRPE profile configurations updated yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {recent.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <div>
                  <Link
                    href={`/admin/studio?cycle=${encodeURIComponent(p.recruitmentId)}`}
                    className="font-bold text-[#142B50] hover:text-[#7357D9]"
                  >
                    {p.recruitment.title} ({p.recruitment.year})
                  </Link>
                  <p className="text-[11px] text-[#78849A]">Status: {p.workflowStatus}</p>
                </div>
                <span className="text-[11px] font-mono text-[#78849A]">
                  {new Date(p.updatedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </AdminShell>
  );
}
