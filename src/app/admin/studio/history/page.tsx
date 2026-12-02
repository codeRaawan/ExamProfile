"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

export default function StudioHistoryPage() {
  const { cmsImportHistory, rollbackCmsImport } = useExamProfile();
  const [feedback, setFeedback] = useState<{
    id: string;
    conflict: boolean;
    message: string;
  } | null>(null);

  const handleRollback = (id: string, force = false) => {
    const res = rollbackCmsImport(id, force);
    setFeedback({ id, conflict: res.conflict, message: res.message });
  };

  return (
    <StudioShell
      title="Studio · Import History & Rollback"
      subtitle="Audit every JSON import and safely roll back to previous record snapshots"
    >
      {feedback && (
        <ClayCard className="p-4 border-[#7357D9]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#142B50]">{feedback.message}</span>
          {feedback.conflict && (
            <ClayButton
              variant="danger"
              size="sm"
              onClick={() => handleRollback(feedback.id, true)}
            >
              Confirm Reconciliation & Rollback
            </ClayButton>
          )}
        </ClayCard>
      )}

      <ClayCard className="overflow-x-auto">
        {cmsImportHistory.length === 0 ? (
          <p className="text-sm text-[#78849A] py-8 text-center">
            No Studio JSON imports recorded yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-2">Import ID / File</th>
                <th className="pb-2">Cycle & Mode</th>
                <th className="pb-2">Summary</th>
                <th className="pb-2">Timestamp</th>
                <th className="pb-2 text-right">Rollback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {cmsImportHistory.map((h) => (
                <tr key={h.id}>
                  <td className="py-3 pr-3">
                    <p className="font-mono font-bold text-[#142B50]">{h.id}</p>
                    <p className="text-xs text-[#78849A]">{h.fileName} (v{h.schemaVersion})</p>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold">{h.recruitmentCycleId}</p>
                    <p className="text-xs text-[#7357D9]">{h.mode}</p>
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#78849A]">
                    New: {h.summary.newRecords} · Updated: {h.summary.updatedRecords}
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs text-[#78849A]">
                    {h.timestamp.slice(0, 19).replace("T", " ")}
                  </td>
                  <td className="py-3 text-right">
                    {h.rolledBackAt ? (
                      <span className="text-xs font-semibold text-[#78849A]">
                        Rolled back ({h.rolledBackAt.slice(0, 10)})
                      </span>
                    ) : (
                      <ClayButton
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRollback(h.id, false)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Rollback
                      </ClayButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ClayCard>
    </StudioShell>
  );
}
