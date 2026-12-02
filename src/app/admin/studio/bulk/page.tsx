"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { CheckCircle2, FileArchive, Upload, XCircle } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { CmsRecruitmentDocument } from "@/lib/cms/schema";
import { validateCmsJson, CmsValidationReport } from "@/lib/cms/validator";

interface BulkFileEntry {
  fileName: string;
  rawText: string;
  report: CmsValidationReport;
  selected: boolean;
}

export default function StudioBulkImportPage() {
  const { recruitments, runCmsImport } = useExamProfile();
  const [entries, setEntries] = useState<BulkFileEntry[]>([]);
  const [summaryMsg, setSummaryMsg] = useState<string | null>(null);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const collected: BulkFileEntry[] = [];

    for (const file of files) {
      if (file.name.toLowerCase().endsWith(".zip")) {
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        const jsonEntries = Object.values(zip.files).filter(
          (f) => !f.dir && f.name.toLowerCase().endsWith(".json")
        );
        for (const jf of jsonEntries) {
          const text = await jf.async("string");
          const report = validateCmsJson(text, {
            mode: "CREATE",
            existingRecruitments: recruitments,
          });
          collected.push({
            fileName: jf.name,
            rawText: text,
            report,
            selected: report.errors.length === 0,
          });
        }
      } else if (file.name.toLowerCase().endsWith(".json")) {
        const text = await file.text();
        const report = validateCmsJson(text, {
          mode: "CREATE",
          existingRecruitments: recruitments,
        });
        collected.push({
          fileName: file.name,
          rawText: text,
          report,
          selected: report.errors.length === 0,
        });
      }
    }

    setEntries(collected);
    setSummaryMsg(null);
  };

  const handleImportSelected = () => {
    const validSelected = entries.filter(
      (en) => en.selected && en.report.errors.length === 0 && en.report.parsed
    );
    let importedCount = 0;

    for (const item of validSelected) {
      runCmsImport({
        doc: item.report.parsed as CmsRecruitmentDocument,
        mode: "CREATE",
        selectedSections: [
          "recruitment",
          "posts",
          "vacancies",
          "salary",
          "eligibility",
          "selection_process",
          "important_dates",
          "cutoffs",
          "official_sources",
        ],
        fileName: item.fileName,
      });
      importedCount += 1;
    }

    setSummaryMsg(
      `Bulk import complete: ${importedCount} recruitment cycle(s) imported in independent transactions.`
    );
  };

  return (
    <StudioShell
      title="Studio · Bulk & ZIP Import"
      subtitle="Upload multiple JSON files or a ZIP package (recruitments/*.json) with per-file validation"
    >
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="px-4 py-3 rounded-[16px] bg-[#F0ECFF] text-[#7357D9] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer border border-[#7357D9]/25">
            <FileArchive className="h-4.5 w-4.5" />
            Select .json files or .zip package
            <input
              type="file"
              multiple
              accept=".json,.zip"
              onChange={handleFilesSelected}
              className="hidden"
            />
          </label>

          {entries.length > 0 && (
            <ClayButton variant="primary" size="sm" onClick={handleImportSelected}>
              <Upload className="h-4 w-4" /> Import Selected Valid Files (
              {entries.filter((e) => e.selected && e.report.errors.length === 0).length})
            </ClayButton>
          )}
        </div>

        {summaryMsg && (
          <div className="p-3 rounded-[12px] bg-[#239B76]/12 text-[#239B76] text-xs font-semibold">
            {summaryMsg}
          </div>
        )}

        {entries.length === 0 ? (
          <p className="text-xs text-[#78849A] py-6 text-center">
            Upload one or more <code>.json</code> files or a <code>.zip</code> archive containing{" "}
            <code>recruitments/*.json</code> to validate each cycle independently.
          </p>
        ) : (
          <div className="space-y-2.5">
            {entries.map((entry, idx) => {
              const valid = entry.report.errors.length === 0;
              return (
                <div
                  key={`${entry.fileName}-${idx}`}
                  className="p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-3 text-xs"
                >
                  <label className="flex items-center gap-3 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      disabled={!valid}
                      checked={entry.selected}
                      onChange={(e) =>
                        setEntries((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, selected: e.target.checked } : it
                          )
                        )
                      }
                      className="accent-[#7357D9]"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-[#142B50] truncate">{entry.fileName}</p>
                      <p className="text-[#78849A]">
                        {entry.report.parsed?.recruitment_cycle_id ?? "Invalid JSON"}
                      </p>
                    </div>
                  </label>

                  {valid ? (
                    <span className="inline-flex items-center gap-1 text-[#239B76] font-bold shrink-0">
                      <CheckCircle2 className="h-4 w-4" /> Valid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#DB5262] font-bold shrink-0">
                      <XCircle className="h-4 w-4" /> {entry.report.errors.length} Error(s)
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ClayCard>
    </StudioShell>
  );
}
