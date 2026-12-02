"use client";

import React, { useState } from "react";
import { Download, Upload } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { adminRecruitmentSchema } from "@/lib/validation";

export default function AdminImportsPage() {
  const { recruitments, upsertRecruitment } = useExamProfile();
  const [jsonInput, setJsonInput] = useState(
    JSON.stringify(
      [
        {
          title: "SSC Stenographer Grade C & D 2026 (Imported Demo)",
          year: 2026,
          advtNumber: "DEMO/SSC/STENO/2026",
          examinationId: "exam-ssc-chsl",
          department: "Central Ministries",
          state: "All India",
          status: "UPCOMING",
          totalVacancies: 1850,
          payLevel: "Level 4 & Level 6",
          basicPay: 25500,
          applicationStart: "2026-12-20",
          applicationEnd: "2027-01-18",
          examDateText: "Apr 2027 (Demo)",
          summary: "Imported via structured JSON bulk import.",
        },
      ],
      null,
      2
    )
  );
  const [importResult, setImportResult] = useState<string | null>(null);

  const handleBulkImport = () => {
    try {
      const parsedArray = JSON.parse(jsonInput) as unknown[];
      if (!Array.isArray(parsedArray)) {
        setImportResult("JSON root must be an array of recruitment objects.");
        return;
      }
      let imported = 0;
      let duplicates = 0;
      let invalid = 0;

      for (const item of parsedArray) {
        const res = adminRecruitmentSchema.safeParse(item);
        if (!res.success) {
          invalid += 1;
          continue;
        }
        const exists = recruitments.some(
          (r) => r.advtNumber.toLowerCase() === res.data.advtNumber.toLowerCase()
        );
        if (exists) {
          duplicates += 1;
          continue;
        }
        const id = `rec-imp-${Date.now()}-${imported}`;
        upsertRecruitment({
          id,
          slug: res.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          title: res.data.title,
          year: res.data.year,
          advtNumber: res.data.advtNumber,
          examinationId: res.data.examinationId,
          organizationId: "org-ssc",
          category: "SSC",
          department: res.data.department,
          state: res.data.state,
          status: res.data.status,
          totalVacancies: res.data.totalVacancies,
          payLevel: res.data.payLevel,
          basicPay: res.data.basicPay,
          estimatedGross: Math.round(res.data.basicPay * 1.72),
          estimatedInHand: Math.round(res.data.basicPay * 1.52),
          applicationFeeGen: 100,
          applicationFeeRes: 0,
          notificationDate: res.data.applicationStart,
          applicationStart: res.data.applicationStart,
          applicationEnd: res.data.applicationEnd,
          examDateText: res.data.examDateText,
          summary: res.data.summary,
          isDemoData: true,
          verificationStatus: "UNVERIFIED",
          vacancies: [],
          eligibilityRules: [],
          stages: [],
          dates: [],
          cutoffs: [],
          sources: [],
        });
        imported += 1;
      }

      setImportResult(
        `Import complete: ${imported} added (UNVERIFIED draft), ${duplicates} duplicate(s) skipped, ${invalid} invalid.`
      );
    } catch {
      setImportResult("Invalid JSON syntax.");
    }
  };

  const handleExportCsv = () => {
    const header = "id,title,advtNumber,status,totalVacancies,applicationEnd\n";
    const rows = recruitments
      .map(
        (r) =>
          `"${r.id}","${r.title.replace(/"/g, '""')}","${r.advtNumber}","${r.status}",${r.totalVacancies},"${r.applicationEnd}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "examprofile-recruitments.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Admin · Bulk Import & Export"
      subtitle="Validated structured JSON import with duplicate detection and CSV export (Zero AI)"
    >
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#142B50]">
            Structured JSON Recruitment Import
          </h2>
          <ClayButton variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Export Catalog CSV
          </ClayButton>
        </div>

        <textarea
          rows={12}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="w-full p-3 text-xs font-mono bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        />

        <ClayButton variant="primary" size="sm" onClick={handleBulkImport}>
          <Upload className="h-4 w-4" /> Validate & Import JSON
        </ClayButton>

        {importResult && (
          <p className="p-3 rounded-[12px] bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold">
            {importResult}
          </p>
        )}
      </ClayCard>
    </AdminShell>
  );
}
