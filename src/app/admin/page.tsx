"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, FileSpreadsheet, Layers, Plus, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";

interface OverviewData {
  metrics: {
    totalOrganisations: number;
    totalExaminations: number;
    totalRecruitments: number;
    totalPosts: number;
    totalProfiles: number;
    publishedProfiles: number;
    draftProfiles: number;
    pendingReviewProfiles: number;
    pendingResearch: number;
    conflictingInfo: number;
    staleInfo: number;
    totalImports: number;
    failedImports: number;
  };
  recentAuditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    detail: string;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/drpe/overview")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const json = await res.json();
        if (active) setData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const m = data?.metrics;

  return (
    <AdminShell
      title="Admin Dashboard"
      subtitle="Organisation → Examination → Recruitment → Edit Profile → Preview → Verify → Publish"
    >
      {/* Real PostgreSQL Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        {[
          ["Organisations", m?.totalOrganisations ?? "—", "text-[#142B50]"],
          ["Examinations", m?.totalExaminations ?? "—", "text-[#7357D9]"],
          ["Recruitment Cycles", m?.totalRecruitments ?? "—", "text-[#142B50]"],
          ["Relational Posts", m?.totalPosts ?? "—", "text-[#7357D9]"],
          ["Published Profiles", m?.publishedProfiles ?? "—", "text-[#239B76]"],
          ["Draft Profiles", m?.draftProfiles ?? "—", "text-[#E6A23C]"],
          ["Pending Verification", m?.pendingReviewProfiles ?? "—", "text-[#7357D9]"],
          ["Pending Research", m?.pendingResearch ?? "—", "text-[#E6A23C]"],
          ["Conflicting Facts", m?.conflictingInfo ?? "—", "text-[#DB5262]"],
          ["Stale / Review Due", m?.staleInfo ?? "—", "text-[#DB5262]"],
        ].map(([label, val, cls]) => (
          <ClayCard key={String(label)} className="p-4">
            <span className="text-xs text-[#78849A] block">{String(label)}</span>
            <span className={`text-2xl font-extrabold ${String(cls)}`}>{String(val)}</span>
          </ClayCard>
        ))}
      </div>

      {/* 4 Core Quick Actions */}
      <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-[#142B50]">Quick Actions</h2>
          <p className="text-xs text-[#78849A]">
            Standard workflow: Organisation → Examination → Recruitment → Recruitment Studio
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/organizations">
            <ClayButton variant="secondary" size="sm">
              <Building2 className="h-3.5 w-3.5" /> Add Organisation
            </ClayButton>
          </Link>
          <Link href="/admin/exams">
            <ClayButton variant="secondary" size="sm">
              <Plus className="h-3.5 w-3.5" /> Add Examination
            </ClayButton>
          </Link>
          <Link href="/admin/recruitments">
            <ClayButton variant="secondary" size="sm">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Add Recruitment
            </ClayButton>
          </Link>
          <Link href="/admin/studio">
            <ClayButton size="sm">
              <Layers className="h-3.5 w-3.5" /> Open Recruitment Studio <ArrowRight className="h-3.5 w-3.5" />
            </ClayButton>
          </Link>
        </div>
      </ClayCard>

      {/* Recent Activity */}
      <ClayCard className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#7357D9]" />
            <h2 className="text-sm font-extrabold text-[#142B50]">Recent Activity (PostgreSQL AuditLog)</h2>
          </div>
          <Link href="/admin/audit" className="text-xs font-bold text-[#7357D9] hover:underline">
            View All Logs →
          </Link>
        </div>

        {!data ? (
          <p className="text-xs text-[#78849A]">Sign in as an administrator to view live database metrics and activity.</p>
        ) : data.recentAuditLogs.length === 0 ? (
          <p className="text-xs text-[#78849A]">No recent audit events recorded.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {data.recentAuditLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <div>
                  <span className="font-mono font-bold text-[#7357D9] mr-2">{log.action}</span>
                  <span className="text-[#17243A]">{log.detail}</span>
                </div>
                <span className="text-[11px] font-mono text-[#78849A]">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </AdminShell>
  );
}
