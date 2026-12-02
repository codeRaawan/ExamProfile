"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import {
  CmsImportMode,
  CmsSectionKey,
  validateTargetContext,
} from "@/lib/cms/importer";
import { RECRUITMENT_TEMPLATES } from "@/lib/cms/templates";
import { validateCmsJson } from "@/lib/cms/validator";

const ALL_SECTIONS: Array<{ key: CmsSectionKey; label: string }> = [
  { key: "recruitment", label: "Recruitment Overview" },
  { key: "posts", label: "Posts" },
  { key: "vacancies", label: "Vacancies" },
  { key: "salary", label: "Salary" },
  { key: "eligibility", label: "Eligibility Rules" },
  { key: "selection_process", label: "Selection Process" },
  { key: "important_dates", label: "Important Dates" },
  { key: "cutoffs", label: "Cutoffs" },
  { key: "official_sources", label: "Official Sources" },
];

function StudioImportManagerContent() {
  const searchParams = useSearchParams();
  const { organizations, examinations, recruitments, runCmsImport, recordAuditLog, profile } =
    useExamProfile();

  const [targetOrgId, setTargetOrgId] = useState(
    searchParams.get("org") ?? organizations[0]?.id ?? ""
  );
  const orgExams = useMemo(
    () => examinations.filter((e) => e.organizationId === targetOrgId),
    [examinations, targetOrgId]
  );

  const [targetExamId, setTargetExamId] = useState(
    searchParams.get("exam") ?? orgExams[0]?.id ?? examinations[0]?.id ?? ""
  );
  const examCycles = useMemo(
    () => recruitments.filter((r) => r.examinationId === targetExamId),
    [recruitments, targetExamId]
  );

  const [targetCycleId, setTargetCycleId] = useState(
    searchParams.get("cycle") ?? examCycles[0]?.id ?? recruitments[0]?.id ?? ""
  );

  const [mode, setMode] = useState<CmsImportMode>("PARTIAL_UPDATE");
  const [selectedSections, setSelectedSections] = useState<CmsSectionKey[]>(["vacancies"]);

  const buildContextualPayload = (orgId: string, examId: string, cycleId: string) => {
    const base = structuredClone(RECRUITMENT_TEMPLATES[0].exampleJson);
    base.examination_id = examId;
    base.recruitment_cycle_id = cycleId;
    if (base.recruitment) {
      base.recruitment.organization_id = orgId;
    }
    return JSON.stringify(base, null, 2);
  };

  const [rawJson, setRawJson] = useState(() =>
    buildContextualPayload(targetOrgId, targetExamId, targetCycleId)
  );
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const report = useMemo(
    () =>
      validateCmsJson(rawJson, {
        mode,
        existingRecruitments: recruitments,
      }),
    [rawJson, mode, recruitments]
  );

  const contextCheck = useMemo(() => {
    if (!report.parsed) return { valid: false, errors: ["Fix JSON schema errors first."] };
    return validateTargetContext({
      doc: report.parsed,
      targetOrganizationId: targetOrgId,
      targetExaminationId: targetExamId,
      targetCycleId,
      mode,
    });
  }, [report.parsed, targetOrgId, targetExamId, targetCycleId, mode]);

  const toggleSection = (key: CmsSectionKey) => {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  const handleDownloadContextualTemplate = () => {
    const payload = buildContextualPayload(targetOrgId, targetExamId, targetCycleId);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${targetCycleId}-template.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    if (!report.parsed || report.errors.length > 0 || !contextCheck.valid) {
      setResultMsg("Cannot import: fix schema or target context mismatch errors.");
      return;
    }
    const rec = runCmsImport({
      doc: report.parsed,
      mode,
      selectedSections:
        mode === "PARTIAL_UPDATE" || mode === "REPLACE_SELECTED_SECTION"
          ? selectedSections
          : ALL_SECTIONS.map((s) => s.key),
      fileName: `context-import-${mode.toLowerCase()}.json`,
    });
    recordAuditLog({
      actorId: profile.email,
      actorRole: "ADMIN",
      action: `JSON_IMPORT_${mode}`,
      entityType: "RecruitmentCycle",
      entityId: rec.recruitmentCycleId,
      detail: `Imported ${rec.summary.totalRecords} record(s) under ${targetOrgId} -> ${targetExamId}`,
    });
    setResultMsg(
      `Import ${rec.id} succeeded (${rec.mode}): ${rec.summary.newRecords} new, ${rec.summary.updatedRecords} updated.`
    );
  };

  const currentTargetRec = recruitments.find((r) => r.id === targetCycleId);

  return (
    <StudioShell
      title="Studio · Context-Aware JSON Import Manager"
      subtitle="Select Organisation → Examination → Recruitment Cycle before validating and importing JSON"
    >
      {/* Mandatory Context Selector */}
      <ClayCard className="p-4 grid md:grid-cols-3 gap-3 text-xs sm:text-sm">
        <div>
          <label className="text-[11px] font-bold text-[#78849A] block mb-1">
            1. Target Organisation
          </label>
          <select
            value={targetOrgId}
            onChange={(e) => {
              const nextOrg = e.target.value;
              setTargetOrgId(nextOrg);
              const nextExams = examinations.filter((x) => x.organizationId === nextOrg);
              const nextExamId = nextExams[0]?.id ?? "";
              setTargetExamId(nextExamId);
              const nextCycles = recruitments.filter((r) => r.examinationId === nextExamId);
              const nextCycleId = nextCycles[0]?.id ?? "";
              setTargetCycleId(nextCycleId);
              setRawJson(buildContextualPayload(nextOrg, nextExamId, nextCycleId));
            }}
            className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] font-semibold"
          >
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.shortName} — {o.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#78849A] block mb-1">
            2. Target Examination
          </label>
          <select
            value={targetExamId}
            onChange={(e) => {
              const nextExam = e.target.value;
              setTargetExamId(nextExam);
              const nextCycles = recruitments.filter((r) => r.examinationId === nextExam);
              const nextCycleId = nextCycles[0]?.id ?? "";
              setTargetCycleId(nextCycleId);
              setRawJson(buildContextualPayload(targetOrgId, nextExam, nextCycleId));
            }}
            className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] font-semibold"
          >
            {orgExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.shortName} — {ex.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#78849A] block mb-1">
            3. Target Recruitment Cycle
          </label>
          <select
            value={targetCycleId}
            onChange={(e) => {
              const nextCycle = e.target.value;
              setTargetCycleId(nextCycle);
              setRawJson(buildContextualPayload(targetOrgId, targetExamId, nextCycle));
            }}
            className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] font-semibold"
          >
            {examCycles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.year})
              </option>
            ))}
          </select>
        </div>
      </ClayCard>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <ClayCard className="lg:col-span-5 space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#142B50]">Import Operation</h2>
            <ClayButton variant="secondary" size="sm" onClick={handleDownloadContextualTemplate}>
              <Download className="h-3.5 w-3.5" /> Template
            </ClayButton>
          </div>

          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as CmsImportMode)}
            className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] text-xs font-semibold"
          >
            <option value="CREATE">CREATE (New Cycle)</option>
            <option value="UPDATE">UPDATE (Full Cycle)</option>
            <option value="PARTIAL_UPDATE">PARTIAL_UPDATE (Selected Sections Only)</option>
            <option value="REPLACE_SELECTED_SECTION">REPLACE_SELECTED_SECTION</option>
            <option value="CLONE_AND_IMPORT">CLONE_AND_IMPORT</option>
          </select>

          {(mode === "PARTIAL_UPDATE" || mode === "REPLACE_SELECTED_SECTION") && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#78849A] block">
                Sections to Update:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SECTIONS.map((sec) => {
                  const active = selectedSections.includes(sec.key);
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => toggleSection(sec.key)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                        active ? "clay-inset-violet text-[#7357D9]" : "bg-[#F3F5FA] text-[#78849A]"
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Context Validation & Before/After Diff Preview */}
          {!contextCheck.valid && (
            <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/25 text-xs text-[#DB5262] space-y-1">
              <p className="font-bold">Target Context Mismatch:</p>
              {contextCheck.errors.map((err, i) => (
                <p key={i}>• {err}</p>
              ))}
            </div>
          )}

          {currentTargetRec && report.parsed && contextCheck.valid && (
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] text-xs space-y-1">
              <p className="font-bold text-[#142B50]">Before → After Diff Preview</p>
              <p className="text-[#78849A]">
                Vacancies: {currentTargetRec.totalVacancies} →{" "}
                {report.parsed.recruitment?.total_vacancies ?? currentTargetRec.totalVacancies}
              </p>
              <p className="text-[#78849A]">
                Posts in JSON: {report.parsed.posts?.length ?? 0}
              </p>
            </div>
          )}

          <ClayButton
            variant="primary"
            className="w-full"
            disabled={report.errors.length > 0 || !contextCheck.valid}
            onClick={handleImport}
          >
            <Upload className="h-4 w-4" /> Execute Context-Validated Import
          </ClayButton>

          {resultMsg && (
            <p className="p-3 rounded-[12px] bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold">
              {resultMsg}
            </p>
          )}
        </ClayCard>

        <ClayCard className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#142B50]">Contextual JSON Payload</span>
            <span
              className={
                report.errors.length === 0 && contextCheck.valid
                  ? "text-[#239B76] font-bold"
                  : "text-[#DB5262] font-bold"
              }
            >
              {report.errors.length === 0 && contextCheck.valid
                ? "Schema & Context Valid"
                : `${report.errors.length} Schema / ${contextCheck.errors.length} Context Error(s)`}
            </span>
          </div>
          <textarea
            rows={20}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            className="w-full p-3 text-xs font-mono bg-[#0C1C35] text-[#F0ECFF] rounded-[14px]"
          />
        </ClayCard>
      </div>
    </StudioShell>
  );
}

export default function StudioImportManagerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading Import Manager...</div>}>
      <StudioImportManagerContent />
    </Suspense>
  );
}
