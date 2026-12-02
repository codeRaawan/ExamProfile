"use client";

import React from "react";
import Link from "next/link";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { RECRUITMENT_TEMPLATES } from "@/lib/cms/templates";
import { SUPPORTED_SCHEMA_VERSIONS } from "@/lib/cms/schema";

export default function StudioOverviewPage() {
  const { recruitments, cmsImportHistory, cmsWorkflowStates } = useExamProfile();

  const drafts = Object.values(cmsWorkflowStates).filter((s) => s === "DRAFT").length;
  const pendingVerify = Object.values(cmsWorkflowStates).filter(
    (s) => s === "PENDING_VERIFICATION"
  ).length;
  const published =
    recruitments.filter((r) => r.verificationStatus === "VERIFIED").length +
    Object.values(cmsWorkflowStates).filter((s) => s === "PUBLISHED").length;

  return (
    <StudioShell>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ["Templates", RECRUITMENT_TEMPLATES.length, "text-[#7357D9]"],
          ["Cycles", recruitments.length, "text-[#142B50]"],
          ["Drafts", drafts, "text-[#E6A23C]"],
          ["Pending Verify", pendingVerify, "text-[#7357D9]"],
          ["Published/Verified", published, "text-[#239B76]"],
          ["Schema Versions", SUPPORTED_SCHEMA_VERSIONS.length, "text-[#142B50]"],
        ].map(([label, val, cls]) => (
          <ClayCard key={String(label)} className="p-4">
            <span className="text-[11px] text-[#78849A] block">{String(label)}</span>
            <span className={`text-2xl font-bold ${String(cls)}`}>{String(val)}</span>
          </ClayCard>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            href: "/admin/studio/templates",
            title: "Template Library",
            desc: "10 reusable base-extended templates (SSC, UPSC, State PSC, Railway, Banking, Police, Teaching, PSU, Single/Multi-Post).",
          },
          {
            href: "/admin/studio/editor",
            title: "3-Panel JSON Editor & Live Preview",
            desc: "Edit JSON with line numbers, 5-level validation, and real-time public profile preview.",
          },
          {
            href: "/admin/studio/import",
            title: "Import Manager",
            desc: "CREATE, UPDATE, PARTIAL_UPDATE (section-level), and CLONE modes with diff preview.",
          },
          {
            href: "/admin/studio/years",
            title: "Recruitment Year Manager",
            desc: "Create new cycles, clone previous years safely as unverified drafts, and compare years.",
          },
          {
            href: "/admin/studio/history",
            title: "Import History & Rollback",
            desc: "Full audit trail of JSON imports with conflict-aware transactional rollback.",
          },
          {
            href: "/admin/studio/bulk",
            title: "Bulk & ZIP Import",
            desc: "Upload multiple JSON files or ZIP packages with per-file validation and selective import.",
          },
        ].map((card) => (
          <Link key={card.href} href={card.href}>
            <ClayCard className="h-full space-y-2 hover:border-[#7357D9]/40 transition">
              <h2 className="text-base font-bold text-[#142B50]">{card.title}</h2>
              <p className="text-xs text-[#78849A]">{card.desc}</p>
            </ClayCard>
          </Link>
        ))}
      </div>

      <ClayCard className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#142B50]">
            Recent Studio Imports ({cmsImportHistory.length})
          </h2>
          <Link href="/admin/studio/editor">
            <ClayButton variant="primary" size="sm">
              Open JSON Editor →
            </ClayButton>
          </Link>
        </div>
        {cmsImportHistory.length === 0 ? (
          <p className="text-xs text-[#78849A]">
            No Studio JSON imports executed yet. Load a template in the JSON Editor or Bulk Import
            to get started.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {cmsImportHistory.slice(0, 5).map((h) => (
              <div
                key={h.id}
                className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between"
              >
                <div>
                  <span className="font-bold text-[#142B50]">{h.recruitmentCycleId}</span>
                  <span className="text-[#78849A] ml-2">
                    {h.mode} · {h.fileName} · v{h.schemaVersion}
                  </span>
                </div>
                <span className="font-mono text-[#7357D9]">{h.workflowState}</span>
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </StudioShell>
  );
}
