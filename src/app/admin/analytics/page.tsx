"use client";

import React, { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { RECRUITMENT_POSTS } from "@/data/posts";
import { DrpeOverviewWidget } from "@/features/recruitment-profile/components/DrpeOverviewWidget";

export default function AdminAnalyticsPage() {
  const {
    examinations,
    recruitments,
    applications,
    watchlist,
    sourceCheckLogs,
    confirmationResponses,
    confirmationPrompts,
  } = useExamProfile();

  const [adminRole, setAdminRole] = useState<"EDITOR" | "VERIFIER">("VERIFIER");

  const activeRecs = recruitments.filter((r) => r.status === "ACTIVE").length;
  const verifiedRecs = recruitments.filter((r) => r.verificationStatus === "VERIFIED").length;
  const verifiedPct =
    recruitments.length > 0 ? Math.round((verifiedRecs / recruitments.length) * 100) : 0;
  const failedChecks = sourceCheckLogs.filter((l) => l.status === "FAILED").length;
  const responseRate =
    confirmationPrompts.length > 0
      ? Math.round((confirmationResponses.length / confirmationPrompts.length) * 100)
      : 0;

  return (
    <AdminShell
      title="Admin · Platform Analytics & Role Governance"
      subtitle="System health, verification coverage, monitoring reliability, and role permissions"
    >
      <DrpeOverviewWidget />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Examinations / Cycles</span>
          <span className="text-2xl font-bold text-[#142B50]">
            {examinations.length} / {recruitments.length}
          </span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Detailed Post Profiles</span>
          <span className="text-2xl font-bold text-[#7357D9]">{RECRUITMENT_POSTS.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Active / Verified %</span>
          <span className="text-2xl font-bold text-[#239B76]">
            {activeRecs} ({verifiedPct}%)
          </span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Monitoring Failures</span>
          <span className="text-2xl font-bold text-[#DB5262]">{failedChecks}</span>
        </ClayCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">Engagement & Confirmation Metrics</h2>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Applied Records</span>
              <span className="text-lg font-bold text-[#142B50]">{applications.length}</span>
            </div>
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Watchlist Items</span>
              <span className="text-lg font-bold text-[#7357D9]">{watchlist.length}</span>
            </div>
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Confirmation Rate</span>
              <span className="text-lg font-bold text-[#239B76]">{responseRate}%</span>
            </div>
          </div>
        </ClayCard>

        <ClayCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#142B50]">
              Editor vs. Verifier Permission Simulation
            </h2>
            <select
              aria-label="Select demo admin role"
              value={adminRole}
              onChange={(e) => setAdminRole(e.target.value as "EDITOR" | "VERIFIER")}
              className="px-3 py-1.5 text-xs font-semibold bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px]"
            >
              <option value="EDITOR">Role: EDITOR</option>
              <option value="VERIFIER">Role: VERIFIER</option>
            </select>
          </div>
          <p className="text-xs text-[#78849A]">
            {adminRole === "EDITOR"
              ? "EDITOR can create/edit DRAFT and PENDING_REVIEW records, but cannot unilaterally mark high-impact eligibility, salary, or cutoff changes as VERIFIED."
              : "VERIFIER can review PENDING_REVIEW records, verify official source URLs, and promote records to VERIFIED / PUBLISHED."}
          </p>
        </ClayCard>
      </div>
    </AdminShell>
  );
}
