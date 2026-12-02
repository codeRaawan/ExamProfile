"use client";

import React, { useState } from "react";
import { AlertTriangle, FileDiff } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import {
  detectNotificationChanges,
  NotificationChangeReport,
} from "@/lib/changeDetector";

const SAMPLE_PREV = `SSC CGL 2026 Notification v1
Total Tentative Vacancies: 14,000
Last Date for Submission: 2026-12-10
Qualification Cutoff Date: 2026-11-30`;

const SAMPLE_NEXT = `SSC CGL 2026 Corrigendum v2
Total Tentative Vacancies: 14,500
Last Date for Submission: 2026-12-18 (Extended)
Qualification Cutoff Date: 2026-12-18`;

export default function AdminChangesPage() {
  const [prevText, setPrevText] = useState(SAMPLE_PREV);
  const [nextText, setNextText] = useState(SAMPLE_NEXT);
  const [isScanned, setIsScanned] = useState(false);
  const [report, setReport] = useState<NotificationChangeReport>(() =>
    detectNotificationChanges(SAMPLE_PREV, SAMPLE_NEXT, false)
  );

  const handleRunDiff = () => {
    setReport(detectNotificationChanges(prevText, nextText, isScanned));
  };

  return (
    <AdminShell
      title="Admin · Notification Change Detector (Non-AI)"
      subtitle="Deterministic text normalization, diffing, and manual review routing for scanned PDFs"
    >
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-3">
          <h2 className="text-sm font-bold text-[#142B50]">Previous Notification Version</h2>
          <textarea
            rows={7}
            value={prevText}
            onChange={(e) => setPrevText(e.target.value)}
            className="w-full p-3 text-xs font-mono bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
          />
        </ClayCard>
        <ClayCard className="space-y-3">
          <h2 className="text-sm font-bold text-[#142B50]">Latest Notification Version</h2>
          <textarea
            rows={7}
            value={nextText}
            onChange={(e) => setNextText(e.target.value)}
            className="w-full p-3 text-xs font-mono bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
          />
          <label className="inline-flex items-center gap-2 text-xs text-[#142B50] cursor-pointer">
            <input
              type="checkbox"
              checked={isScanned}
              onChange={(e) => setIsScanned(e.target.checked)}
              className="accent-[#7357D9]"
            />
            Simulate scanned/unparseable PDF
          </label>
        </ClayCard>
      </div>

      <ClayButton variant="primary" size="sm" onClick={handleRunDiff}>
        <FileDiff className="h-4 w-4" /> Compare Notification Versions
      </ClayButton>

      <ClayCard className="space-y-3">
        <h2 className="text-base font-bold text-[#142B50]">Detected Diff & Classification</h2>
        {report.requiresManualReview ? (
          <div className="p-4 rounded-[14px] bg-[#E6A23C]/15 text-[#b57918] text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {report.reviewReason}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {report.detectedCategories.map((cat) => (
                <span
                  key={cat}
                  className="px-2.5 py-1 rounded-full bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold"
                >
                  {cat}
                </span>
              ))}
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              {report.diffLines.map((line, i) => (
                <div
                  key={i}
                  className={`px-3 py-1.5 rounded-[10px] ${
                    line.type === "ADDED"
                      ? "bg-[#239B76]/12 text-[#239B76]"
                      : line.type === "REMOVED"
                      ? "bg-[#DB5262]/12 text-[#DB5262]"
                      : "bg-[#F8F9FD] text-[#78849A]"
                  }`}
                >
                  {line.type === "ADDED" ? "+ " : line.type === "REMOVED" ? "- " : "  "}
                  {line.text}
                </div>
              ))}
            </div>
          </>
        )}
      </ClayCard>
    </AdminShell>
  );
}
