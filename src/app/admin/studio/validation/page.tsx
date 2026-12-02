"use client";

import React from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

export default function StudioValidationReportsPage() {
  const { recruitments } = useExamProfile();

  return (
    <StudioShell
      title="Studio · Validation & Publication Readiness"
      subtitle="Audit every recruitment cycle against Level 5 publication readiness criteria"
    >
      <ClayCard className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
              <th className="pb-2">Recruitment Cycle</th>
              <th className="pb-2">Verification</th>
              <th className="pb-2">Sources</th>
              <th className="pb-2">Dates / Rules</th>
              <th className="pb-2 text-right">Publication Readiness</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {recruitments.map((r) => {
              const hasSources = r.sources.length > 0;
              const hasRules = r.eligibilityRules.length > 0;
              const ready = hasSources && hasRules && r.verificationStatus === "VERIFIED";
              return (
                <tr key={r.id}>
                  <td className="py-2.5 font-semibold text-[#142B50]">{r.title}</td>
                  <td className="py-2.5">
                    <VerificationBadge status={r.verificationStatus} />
                  </td>
                  <td className="py-2.5">{r.sources.length}</td>
                  <td className="py-2.5">
                    {r.dates.length} dates · {r.eligibilityRules.length} rules
                  </td>
                  <td className="py-2.5 text-right">
                    {ready ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#239B76]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#b57918]">
                        <AlertTriangle className="h-3.5 w-3.5" /> Needs Verification
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ClayCard>
    </StudioShell>
  );
}
