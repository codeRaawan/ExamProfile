"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  Sparkles,
  Upload,
  Wand2,
  XCircle,
} from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { DrpeProfileBuilder } from "@/features/recruitment-profile/components/DrpeProfileBuilder";
import {
  ClayButton,
  ClayCard,
  RecruitmentStatusBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { RECRUITMENT_TEMPLATES } from "@/lib/cms/templates";
import { validateCmsJson } from "@/lib/cms/validator";
import { CmsImportMode, mapCmsDocumentToEntities } from "@/lib/cms/importer";

function StudioEditorContent() {
  const searchParams = useSearchParams();
  const initialTemplateId = searchParams.get("template") ?? RECRUITMENT_TEMPLATES[0].id;
  const initialTemplate =
    RECRUITMENT_TEMPLATES.find((t) => t.id === initialTemplateId) ?? RECRUITMENT_TEMPLATES[0];

  const { recruitments, runCmsImport, setCycleWorkflowState, cmsWorkflowStates } =
    useExamProfile();
  const [editorMode, setEditorMode] = useState<"drpe" | "legacy">("drpe");

  const [jsonText, setJsonText] = useState<string>(() =>
    JSON.stringify(initialTemplate.exampleJson, null, 2)
  );
  const [importMode, setImportMode] = useState<CmsImportMode>("CREATE");
  const [mobilePanel, setMobilePanel] = useState<"editor" | "validation" | "preview">("editor");
  const [previewTab, setPreviewTab] = useState<
    "Overview" | "Posts & Salary" | "Vacancies" | "Eligibility" | "Dates" | "Syllabus"
  >("Overview");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const report = useMemo(
    () =>
      validateCmsJson(jsonText, {
        mode: importMode,
        existingRecruitments: recruitments,
      }),
    [jsonText, importMode, recruitments]
  );

  const mappedPreview = useMemo(() => {
    if (!report.validSchema || !report.parsed) return null;
    return mapCmsDocumentToEntities(report.parsed);
  }, [report]);

  const handleFormat = () => {
    try {
      const obj = JSON.parse(jsonText);
      setJsonText(JSON.stringify(obj, null, 2));
    } catch {
      // Keep raw text so user can fix syntax error line
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.parsed?.recruitment_cycle_id ?? "recruitment-draft"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (targetState: "DRAFT" | "PENDING_VERIFICATION" | "PUBLISHED") => {
    if (!report.parsed || report.errors.length > 0) {
      setStatusMessage("Fix validation errors before importing.");
      return;
    }
    if (
      targetState === "PUBLISHED" &&
      report.parsed.recruitment?.verification_status !== "VERIFIED"
    ) {
      setStatusMessage(
        "Cannot publish unverified data. Set verification_status to VERIFIED or submit for verification."
      );
      return;
    }

    const docWithState = { ...report.parsed, workflow_state: targetState };
    const record = runCmsImport({
      doc: docWithState,
      mode: importMode,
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
      fileName: "studio-editor.json",
    });
    setCycleWorkflowState(record.recruitmentCycleId, targetState);
    setStatusMessage(
      `Imported "${record.recruitmentCycleId}" (${importMode}) with workflow state ${targetState}.`
    );
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const lineCount = jsonText.split("\n").length;

  return (
    <StudioShell
      title="Studio · 3-Panel DRPE Profile Builder & JSON Editor"
      subtitle="Build dynamic tabs, nested sections, and universal components, validate JSON, and publish to PostgreSQL"
    >
      <div className="flex items-center gap-2">
        <ClayButton
          type="button"
          size="sm"
          variant={editorMode === "drpe" ? "primary" : "secondary"}
          onClick={() => setEditorMode("drpe")}
        >
          DRPE Visual Builder &amp; Publisher (PostgreSQL)
        </ClayButton>
        <ClayButton
          type="button"
          size="sm"
          variant={editorMode === "legacy" ? "primary" : "secondary"}
          onClick={() => setEditorMode("legacy")}
        >
          Legacy Studio JSON Editor
        </ClayButton>
      </div>

      {editorMode === "drpe" ? (
        <DrpeProfileBuilder initialRecruitmentId={searchParams.get("cycle") ?? undefined} />
      ) : (
        <>
      {/* Top Toolbar */}
      <ClayCard className="p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Load template"
            defaultValue={initialTemplate.id}
            onChange={(e) => {
              const tpl = RECRUITMENT_TEMPLATES.find((t) => t.id === e.target.value);
              if (tpl) setJsonText(JSON.stringify(tpl.exampleJson, null, 2));
            }}
            className="px-3 py-2 text-xs font-semibold bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          >
            {RECRUITMENT_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                Template: {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Import mode"
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as CmsImportMode)}
            className="px-3 py-2 text-xs font-semibold bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          >
            <option value="CREATE">Mode: CREATE</option>
            <option value="UPDATE">Mode: UPDATE</option>
            <option value="PARTIAL_UPDATE">Mode: PARTIAL_UPDATE</option>
            <option value="CLONE">Mode: CLONE</option>
          </select>

          <label className="px-3 py-2 text-xs font-semibold bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#F0ECFF]">
            <Upload className="h-3.5 w-3.5 text-[#7357D9]" />
            Upload .json
            <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ClayButton variant="secondary" size="sm" onClick={handleFormat}>
            <Wand2 className="h-3.5 w-3.5" /> Format
          </ClayButton>
          <ClayButton
            variant="secondary"
            size="sm"
            onClick={() => navigator.clipboard.writeText(jsonText)}
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </ClayButton>
          <ClayButton variant="secondary" size="sm" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" /> Download
          </ClayButton>
          <ClayButton
            variant="secondary"
            size="sm"
            disabled={report.errors.length > 0}
            onClick={() => handleImport("DRAFT")}
          >
            Save Draft
          </ClayButton>
          <ClayButton
            variant="primary"
            size="sm"
            disabled={report.errors.length > 0}
            onClick={() => handleImport("PENDING_VERIFICATION")}
          >
            Submit for Verification
          </ClayButton>
        </div>
      </ClayCard>

      {statusMessage && (
        <div className="p-3 rounded-[14px] bg-[#F0ECFF] border border-[#7357D9]/25 text-xs font-semibold text-[#142B50]">
          {statusMessage}
        </div>
      )}

      {/* Mobile Panel Switcher */}
      <div className="lg:hidden flex gap-1.5 bg-white p-1 rounded-[14px] border border-[#E8EBF3]">
        {(["editor", "validation", "preview"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobilePanel(tab)}
            className={`flex-1 py-2 rounded-[10px] text-xs font-semibold capitalize cursor-pointer ${
              mobilePanel === tab ? "clay-inset-violet text-[#7357D9]" : "text-[#78849A]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 3-Panel Desktop Workspace */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: JSON Editor */}
        <ClayCard
          className={`lg:col-span-5 p-3 space-y-2 ${
            mobilePanel !== "editor" ? "hidden lg:block" : ""
          }`}
        >
          <div className="flex items-center justify-between text-xs px-1">
            <span className="font-bold text-[#142B50]">JSON Document ({lineCount} lines)</span>
            <span className="font-mono text-[#78849A]">Schema v2.0</span>
          </div>
          <textarea
            aria-label="Recruitment JSON Editor"
            rows={26}
            spellCheck={false}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="w-full p-3 text-[11px] leading-relaxed font-mono bg-[#0C1C35] text-[#F0ECFF] rounded-[14px] border border-[#142B50] focus:outline-none"
          />
          <p className="text-[11px] text-[#78849A] px-1">
            Tip: Supported top-level keys:{" "}
            <code>
              schema_version, entity_type, examination_id, recruitment_cycle_id, recruitment,
              posts, selection_process, important_dates, cutoffs, syllabus, official_sources
            </code>
          </p>
        </ClayCard>

        {/* CENTER: 5-Level Validation Report */}
        <ClayCard
          className={`lg:col-span-3 p-4 space-y-3 ${
            mobilePanel !== "validation" ? "hidden lg:block" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#142B50]">Validation Report</h2>
            {report.errors.length === 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#239B76]">
                <CheckCircle2 className="h-4 w-4" /> Valid
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#DB5262]">
                <XCircle className="h-4 w-4" /> {report.errors.length} Error(s)
              </span>
            )}
          </div>

          <div className="space-y-2 max-h-[480px] overflow-y-auto text-xs">
            {report.errors.map((err, i) => (
              <div
                key={`err-${i}`}
                className="p-2.5 rounded-[12px] bg-[#DB5262]/10 border border-[#DB5262]/25 text-[#DB5262]"
              >
                <p className="font-bold">
                  L{err.level} Error · {err.path}
                </p>
                <p>{err.message}</p>
              </div>
            ))}
            {report.warnings.map((w, i) => (
              <div
                key={`warn-${i}`}
                className="p-2.5 rounded-[12px] bg-[#E6A23C]/12 border border-[#E6A23C]/25 text-[#b57918]"
              >
                <p className="font-bold">
                  L{w.level} Warning · {w.path}
                </p>
                <p>{w.message}</p>
              </div>
            ))}
            {report.info.map((inf, i) => (
              <div
                key={`inf-${i}`}
                className="p-2.5 rounded-[12px] bg-[#F0ECFF] text-[#7357D9]"
              >
                <p className="font-bold">Info · {inf.path}</p>
                <p>{inf.message}</p>
              </div>
            ))}
          </div>

          {mappedPreview && (
            <div className="pt-2 border-t border-[#E8EBF3] space-y-2 text-xs">
              <p className="text-[#78849A]">
                Workflow State:{" "}
                <strong className="text-[#142B50]">
                  {cmsWorkflowStates[mappedPreview.recruitment.id] ??
                    report.parsed?.workflow_state ??
                    "DRAFT"}
                </strong>
              </p>
              <ClayButton
                variant="primary"
                size="sm"
                className="w-full"
                disabled={!report.publicationReady}
                onClick={() => handleImport("PUBLISHED")}
              >
                <Sparkles className="h-3.5 w-3.5" /> Approve & Publish
              </ClayButton>
            </div>
          )}
        </ClayCard>

        {/* RIGHT: Live Public Recruitment Profile Preview */}
        <ClayCard
          className={`lg:col-span-4 p-4 space-y-3 ${
            mobilePanel !== "preview" ? "hidden lg:block" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#142B50]">Live Public Profile Preview</h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#F3F5FA] text-[#78849A]">
              Real-Time
            </span>
          </div>

          {!mappedPreview ? (
            <div className="p-6 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] text-center space-y-2">
              <AlertCircle className="h-6 w-6 text-[#DB5262] mx-auto" />
              <p className="text-xs font-bold text-[#142B50]">Preview Paused</p>
              <p className="text-xs text-[#78849A]">
                Invalid JSON cannot be rendered as public content. Fix schema errors in the editor.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  <RecruitmentStatusBadge status={mappedPreview.recruitment.status} />
                  <VerificationBadge status={mappedPreview.recruitment.verificationStatus} />
                </div>
                <h3 className="text-base font-bold text-[#142B50]">
                  {mappedPreview.recruitment.title}
                </h3>
                <p className="text-xs text-[#78849A]">
                  {mappedPreview.recruitment.advtNumber} ·{" "}
                  {mappedPreview.recruitment.totalVacancies.toLocaleString("en-IN")} vacancies
                </p>
              </div>

              <div className="flex gap-1 overflow-x-auto pb-1">
                {(["Overview", "Posts & Salary", "Vacancies", "Eligibility", "Dates", "Syllabus"] as const).map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPreviewTab(t)}
                      className={`px-2.5 py-1 rounded-[10px] text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                        previewTab === t
                          ? "clay-inset-violet text-[#7357D9]"
                          : "bg-[#F3F5FA] text-[#78849A]"
                      }`}
                    >
                      {t}
                    </button>
                  )
                )}
              </div>

              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] text-xs space-y-2 max-h-80 overflow-y-auto">
                {previewTab === "Overview" && (
                  <>
                    <p>{mappedPreview.recruitment.summary}</p>
                    <p className="text-[#78849A]">
                      Window: {mappedPreview.recruitment.applicationStart} →{" "}
                      {mappedPreview.recruitment.applicationEnd}
                    </p>
                  </>
                )}
                {previewTab === "Posts & Salary" &&
                  (mappedPreview.posts.length === 0 ? (
                    <p className="text-[#78849A]">No posts defined in JSON.</p>
                  ) : (
                    mappedPreview.posts.map((p) => (
                      <div key={p.id} className="p-2 rounded-[10px] bg-white border border-[#E8EBF3]">
                        <p className="font-bold text-[#142B50]">{p.postName}</p>
                        <p className="text-[#78849A]">
                          {p.salary.payLevel} · Basic ₹{p.salary.basicPay.toLocaleString("en-IN")}
                        </p>
                      </div>
                    ))
                  ))}
                {previewTab === "Vacancies" &&
                  mappedPreview.recruitment.vacancies.map((v) => (
                    <div key={v.id} className="flex justify-between">
                      <span>{v.postName}</span>
                      <span className="font-bold">{v.total}</span>
                    </div>
                  ))}
                {previewTab === "Eligibility" &&
                  mappedPreview.posts.map((p) => (
                    <div key={p.id}>
                      <strong>{p.postName}:</strong> {p.eligibility.minAge}–{p.eligibility.maxAge}{" "}
                      yrs · {p.eligibility.requiredEducation}
                    </div>
                  ))}
                {previewTab === "Dates" &&
                  mappedPreview.recruitment.dates.map((d) => (
                    <div key={d.id} className="flex justify-between">
                      <span>{d.label}</span>
                      <span className="font-mono text-[#7357D9]">{d.date}</span>
                    </div>
                  ))}
                {previewTab === "Syllabus" &&
                  (report.parsed?.syllabus?.length ? (
                    report.parsed.syllabus.map((s) => (
                      <div key={s.subject}>
                        <strong>{s.subject}:</strong> {s.units.map((u) => u.unit).join(", ")}
                      </div>
                    ))
                  ) : (
                    <p className="text-[#78849A]">No syllabus sections included.</p>
                  ))}
              </div>
            </div>
          )}
        </ClayCard>
      </div>
        </>
      )}
    </StudioShell>
  );
}

export default function StudioEditorPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading JSON Editor...</div>}>
      <StudioEditorContent />
    </Suspense>
  );
}
