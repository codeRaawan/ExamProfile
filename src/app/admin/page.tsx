"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Building2, FileSpreadsheet, Layers, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { DrpeOverviewWidget } from "@/features/recruitment-profile/components/DrpeOverviewWidget";

export default function AdminOverviewPage() {
  const { organizations, examinations, recruitments, cmsImportHistory, auditLogs } =
    useExamProfile();

  const activeCount = recruitments.filter((r) => r.status === "ACTIVE").length;
  const verifiedSources = recruitments.reduce(
    (sum, r) => sum + r.sources.filter((s) => s.status === "VERIFIED").length,
    0
  );

  return (
    <AdminShell
      title="Admin Dashboard"
      subtitle="Organisation → Examination → Recruitment Cycle Control Center"
    >
      <DrpeOverviewWidget />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Organisations</span>
          <span className="text-2xl font-bold text-[#142B50]">{organizations.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Examinations</span>
          <span className="text-2xl font-bold text-[#7357D9]">{examinations.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Active Cycles</span>
          <span className="text-2xl font-bold text-[#239B76]">{activeCount}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Verified Sources / Audits</span>
          <span className="text-2xl font-bold text-[#142B50]">
            {verifiedSources} / {auditLogs.length}
          </span>
        </ClayCard>
      </div>

      {/* Primary Hierarchical Workflow */}
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#142B50]">
              Centralized Recruitment Hierarchy
            </h2>
            <p className="text-xs text-[#78849A]">
              Manage all recruitment data inside one context without switching global tabs.
            </p>
          </div>
          <Link href="/admin/recruitments">
            <ClayButton variant="primary" size="sm">
              Open Recruitment Management <ArrowRight className="h-3.5 w-3.5" />
            </ClayButton>
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Link href="/admin/organizations">
            <div className="p-4 rounded-[20px] bg-[#F8F9FD] border border-[#E8EBF3] hover:border-[#7357D9]/40 transition space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-[#7357D9] font-bold text-sm">
                <Building2 className="h-4 w-4" /> 1. Organisations
              </div>
              <p className="text-xs text-[#78849A]">
                Create, edit, and verify conducting bodies (SSC, UPSC, BPSC, RRB, IBPS).
              </p>
            </div>
          </Link>
          <Link href="/admin/exams">
            <div className="p-4 rounded-[20px] bg-[#F8F9FD] border border-[#E8EBF3] hover:border-[#7357D9]/40 transition space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-[#7357D9] font-bold text-sm">
                <Layers className="h-4 w-4" /> 2. Examinations
              </div>
              <p className="text-xs text-[#78849A]">
                Select an organisation to manage its examinations and clone structures.
              </p>
            </div>
          </Link>
          <Link href="/admin/recruitments">
            <div className="p-4 rounded-[20px] bg-[#F8F9FD] border border-[#E8EBF3] hover:border-[#7357D9]/40 transition space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-[#239B76] font-bold text-sm">
                <FileSpreadsheet className="h-4 w-4" /> 3. Recruitment Editor
              </div>
              <p className="text-xs text-[#78849A]">
                11-section centralized editor: Overview, Notifications, Dates, Vacancies, Posts,
                Eligibility, Cutoffs & Syllabus.
              </p>
            </div>
          </Link>
        </div>
      </ClayCard>

      {/* Secondary Cross-Recruitment Tools & Studio */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            href: "/admin/studio/import",
            title: "Context-Aware JSON Import",
            desc: `Select Org → Exam → Cycle before importing (${cmsImportHistory.length} recorded imports).`,
          },
          {
            href: "/admin/monitoring",
            title: "Monitoring & Notifications",
            desc: "Method A official public source monitoring and student response statistics.",
          },
          {
            href: "/admin/studio",
            title: "Recruitment Studio",
            desc: "Template library, 3-panel JSON editor, schema versions, and bulk ZIP imports.",
          },
          {
            href: "/admin/vacancies",
            title: "Cross-Cycle Vacancy Report",
            desc: "Secondary cross-recruitment vacancy search & matrix overview.",
          },
          {
            href: "/admin/cutoffs",
            title: "Cross-Cycle Cutoff Report",
            desc: "Secondary cross-recruitment cutoff reporting.",
          },
          {
            href: "/admin/audit",
            title: "Audit Logs & Governance",
            desc: "Inspect every organisation, examination, import, and publishing action.",
          },
        ].map((card) => (
          <Link key={card.href} href={card.href}>
            <ClayCard className="h-full space-y-1.5 hover:border-[#7357D9]/40 transition p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#142B50]">
                <ShieldCheck className="h-4 w-4 text-[#7357D9]" />
                {card.title}
              </div>
              <p className="text-xs text-[#78849A]">{card.desc}</p>
            </ClayCard>
          </Link>
        ))}
      </div>
    </AdminShell>
  );
}
