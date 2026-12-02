"use client";

import React from "react";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

export default function AdminSourcesPage() {
  const { recruitments, upsertRecruitment } = useExamProfile();

  const toggleVerify = (recruitmentId: string, sourceId: string) => {
    const rec = recruitments.find((r) => r.id === recruitmentId);
    if (!rec) return;
    const nextSources = rec.sources.map((s) =>
      s.id === sourceId
        ? {
            ...s,
            status: s.status === "VERIFIED" ? ("ILLUSTRATIVE_DEMO" as const) : ("VERIFIED" as const),
            lastVerifiedDate: new Date().toISOString().slice(0, 10),
          }
        : s
    );
    upsertRecruitment({ ...rec, sources: nextSources });
  };

  return (
    <AdminShell title="Admin · Official Sources & Provenance">
      <ClayCard className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
              <th className="pb-3">Recruitment & Source</th>
              <th className="pb-3">Last Verified</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {recruitments.slice(0, 12).map((rec) => {
              const src = rec.sources[0];
              if (!src) return null;
              return (
                <tr key={rec.id}>
                  <td className="py-3 pr-3">
                    <p className="font-bold text-[#142B50]">{rec.title}</p>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#7357D9] inline-flex items-center gap-1 hover:underline"
                    >
                      {src.url} <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#78849A]">{src.lastVerifiedDate}</td>
                  <td className="py-3 pr-3">
                    <VerificationBadge status={src.status} />
                  </td>
                  <td className="py-3 text-right">
                    <ClayButton
                      variant="secondary"
                      size="sm"
                      onClick={() => toggleVerify(rec.id, src.id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#239B76]" />
                      {src.status === "VERIFIED" ? "Revert to Demo" : "Mark Verified"}
                    </ClayButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ClayCard>
    </AdminShell>
  );
}
