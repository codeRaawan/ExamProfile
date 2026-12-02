"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  History,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
} from "lucide-react";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { getPostsForRecruitment, POST_CUTOFFS } from "@/data/posts";
import {
  APPROVED_COMPONENT_TYPES,
  DrpeComponent,
  DrpeComponentType,
  DrpeProfileDocument,
  DrpeTab,
} from "../schemas/drpeSchema";
import { validateDrpeDocument } from "../schemas/drpeValidator";
import { buildDrpeFromLegacyRecruitment, generateDrpeTemplate } from "../lib/legacyAdapter";
import { DynamicProfileRenderer } from "./DynamicProfileRenderer";

interface VersionItem {
  id: string;
  versionNumber: number;
  changeSummary: string;
  publicationStatus: string;
  verificationStatus: string;
  createdAt: string;
}

function defaultComponentForType(type: DrpeComponentType): DrpeComponent {
  switch (type) {
    case "hero":
      return { type: "hero", title: "Section Headline", subtitle: "Summary details", visible: true };
    case "stat_cards":
      return {
        type: "stat_cards",
        items: [{ label: "Total Posts", value: 100, tone: "violet" }],
        visible: true,
      };
    case "text":
      return { type: "text", paragraphs: ["Enter official recruitment details here."], visible: true };
    case "table":
      return {
        type: "table",
        title: "Dynamic Table",
        columns: [
          { key: "item", label: "Item", align: "left", format: "text" },
          { key: "value", label: "Value", align: "right", format: "text" },
        ],
        rows: [{ item: "Example Row", value: "100" }],
        visible: true,
      };
    case "data_grid":
      return {
        type: "data_grid",
        items: [{ label: "Key", value: "Value" }],
        visible: true,
      };
    case "post_list":
      return {
        type: "post_list",
        posts: [{ postName: "Sample Post", department: "Ministry", payLevel: "Level 7", vacancies: 50 }],
        visible: true,
      };
    case "accordion":
      return {
        type: "accordion",
        items: [{ heading: "Rule Clause 1", body: "Detailed eligibility rule.", defaultOpen: true }],
        visible: true,
      };
    case "category_breakdown":
      return {
        type: "category_breakdown",
        categories: [
          { code: "UR", count: 40 },
          { code: "OBC", count: 27 },
          { code: "SC", count: 15 },
          { code: "ST", count: 8 },
          { code: "EWS", count: 10 },
        ],
        visible: true,
      };
    case "timeline":
      return {
        type: "timeline",
        events: [{ label: "Application Window", dateText: "TBD", status: "upcoming" }],
        visible: true,
      };
    case "notice":
      return {
        type: "notice",
        title: "Important Notice",
        message: "Verify all dates with official notification.",
        severity: "info",
        visible: true,
      };
    case "document_list":
      return {
        type: "document_list",
        documents: [{ title: "Official Notification PDF", url: "https://ssc.gov.in" }],
        visible: true,
      };
    case "comparison":
      return {
        type: "comparison",
        subjects: ["Post A", "Post B"],
        criteria: [{ label: "Pay Level", values: ["Level 7", "Level 6"] }],
        visible: true,
      };
    case "nested_sections":
      return { type: "nested_sections", note: "Nested sub-sections container", visible: true };
  }
}

export function DrpeProfileBuilder({ initialRecruitmentId }: { initialRecruitmentId?: string }) {
  const { organizations, examinations, recruitments } = useExamProfile();

  const initialRec =
    recruitments.find((r) => r.id === initialRecruitmentId) ?? recruitments[0];

  const [orgId, setOrgId] = useState(initialRec?.organizationId ?? organizations[0]?.id ?? "");
  const orgExams = useMemo(
    () => examinations.filter((e) => e.organizationId === orgId),
    [examinations, orgId]
  );
  const [examId, setExamId] = useState(initialRec?.examinationId ?? orgExams[0]?.id ?? "");
  const examCycles = useMemo(
    () => recruitments.filter((r) => r.examinationId === examId),
    [recruitments, examId]
  );
  const [recruitmentId, setRecruitmentId] = useState(initialRec?.id ?? examCycles[0]?.id ?? "");

  const selectedRecruitment = useMemo(
    () => recruitments.find((r) => r.id === recruitmentId) ?? recruitments[0],
    [recruitments, recruitmentId]
  );

  const [jsonText, setJsonText] = useState(() => {
    if (!selectedRecruitment) return "{}";
    const posts = getPostsForRecruitment(selectedRecruitment);
    const pCuts = POST_CUTOFFS.filter((c) => c.recruitmentId === selectedRecruitment.id);
    return JSON.stringify(buildDrpeFromLegacyRecruitment(selectedRecruitment, posts, pCuts), null, 2);
  });

  const [selectedTabId, setSelectedTabId] = useState("overview");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [changeSummary, setChangeSummary] = useState("Updated dynamic profile layout");
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [concurrencyVersion, setConcurrencyVersion] = useState<number | undefined>(undefined);
  const [workflowStatus, setWorkflowStatus] = useState<string>("DRAFT");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validation = useMemo(() => validateDrpeDocument(jsonText), [jsonText]);

  const loadFromDb = useCallback(async (recId: string) => {
    setErrorMsg(null);
    const res = await fetch(`/api/admin/drpe/profiles/${encodeURIComponent(recId)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (data?.configuration?.draftConfig) {
      setJsonText(JSON.stringify(data.configuration.draftConfig, null, 2));
      setVersions(data.configuration.versions ?? []);
      setConcurrencyVersion(data.configuration.concurrencyVersion);
      setWorkflowStatus(data.configuration.workflowStatus ?? "DRAFT");
    } else {
      const rec = recruitments.find((r) => r.id === recId);
      if (rec) {
        const posts = getPostsForRecruitment(rec);
        const pCuts = POST_CUTOFFS.filter((c) => c.recruitmentId === rec.id);
        setJsonText(JSON.stringify(buildDrpeFromLegacyRecruitment(rec, posts, pCuts), null, 2));
        setVersions([]);
        setConcurrencyVersion(undefined);
        setWorkflowStatus("DRAFT");
      }
    }
  }, [recruitments]);

  useEffect(() => {
    if (!recruitmentId) return;
    const t = setTimeout(() => {
      void loadFromDb(recruitmentId);
    }, 0);
    return () => clearTimeout(t);
  }, [recruitmentId, loadFromDb]);

  const mutateDoc = (updater: (doc: DrpeProfileDocument) => DrpeProfileDocument) => {
    if (!validation.parsed) return;
    const next = updater(structuredClone(validation.parsed));
    setJsonText(JSON.stringify(next, null, 2));
  };

  const handleAddTab = () => {
    mutateDoc((doc) => {
      const idx = doc.layout.tabs.length + 1;
      const newTab: DrpeTab = {
        id: `custom-tab-${idx}`,
        title: `Custom Tab ${idx}`,
        slug: `custom-tab-${idx}`,
        icon: "sparkles",
        order: idx,
        visible: true,
        enabled: true,
        sections: [
          {
            id: `custom-sec-${idx}`,
            title: "New Section",
            order: 1,
            visible: true,
            components: [defaultComponentForType("text")],
          },
        ],
      };
      doc.layout.tabs.push(newTab);
      setSelectedTabId(newTab.id);
      return doc;
    });
  };

  const handleMoveTab = (tabId: string, dir: -1 | 1) => {
    mutateDoc((doc) => {
      const sorted = [...doc.layout.tabs].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((t) => t.id === tabId);
      const swapIdx = idx + dir;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return doc;
      const tmp = sorted[idx];
      sorted[idx] = sorted[swapIdx];
      sorted[swapIdx] = tmp;
      doc.layout.tabs = sorted.map((t, i) => ({ ...t, order: i + 1 }));
      return doc;
    });
  };

  const handleAddComponent = (compType: DrpeComponentType) => {
    mutateDoc((doc) => {
      const tab = doc.layout.tabs.find((t) => t.id === selectedTabId) ?? doc.layout.tabs[0];
      if (!tab) return doc;
      if (tab.sections.length === 0) {
        tab.sections.push({
          id: `${tab.id}-sec-1`,
          title: `${tab.title} Details`,
          order: 1,
          visible: true,
          components: [],
        });
      }
      tab.sections[0].components.push(defaultComponentForType(compType));
      return doc;
    });
  };

  const handleSaveDraft = async () => {
    if (!validation.valid || !validation.parsed) {
      setErrorMsg("Fix JSON validation errors before saving draft.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/drpe/profiles/${encodeURIComponent(recruitmentId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document: validation.parsed,
          changeSummary,
          expectedConcurrencyVersion: concurrencyVersion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save draft.");
        return;
      }
      setStatusMsg(`Saved draft v${data.version.versionNumber} to PostgreSQL.`);
      await loadFromDb(recruitmentId);
    } finally {
      setBusy(false);
    }
  };

  const handleWorkflow = async (
    action: "submit_review" | "verify" | "publish" | "rollback",
    versionId?: string
  ) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/drpe/profiles/${encodeURIComponent(recruitmentId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, versionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? `Workflow action ${action} failed.`);
        return;
      }
      setStatusMsg(`Action "${action}" succeeded (${data.configuration.workflowStatus}).`);
      await loadFromDb(recruitmentId);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${recruitmentId}-drpe-profile.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Context Selector Bar */}
      <ClayCard className="p-4 grid md:grid-cols-4 gap-3 text-xs">
        <label className="space-y-1">
          <span className="font-bold text-[#142B50]">1. Organisation</span>
          <select
            value={orgId}
            onChange={(e) => {
              const nextOrg = e.target.value;
              setOrgId(nextOrg);
              const firstExam = examinations.find((ex) => ex.organizationId === nextOrg);
              if (firstExam) {
                setExamId(firstExam.id);
                const firstRec = recruitments.find((r) => r.examinationId === firstExam.id);
                if (firstRec) setRecruitmentId(firstRec.id);
              }
            }}
            className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          >
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.shortName} — {o.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[#142B50]">2. Examination</span>
          <select
            value={examId}
            onChange={(e) => {
              const nextExam = e.target.value;
              setExamId(nextExam);
              const firstRec = recruitments.find((r) => r.examinationId === nextExam);
              if (firstRec) setRecruitmentId(firstRec.id);
            }}
            className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          >
            {orgExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.shortName}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[#142B50]">3. Recruitment Cycle</span>
          <select
            value={recruitmentId}
            onChange={(e) => setRecruitmentId(e.target.value)}
            className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          >
            {examCycles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.year})
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col justify-end gap-1">
          <span className="text-[11px] font-bold text-[#78849A]">Workflow Status: {workflowStatus}</span>
          <div className="flex flex-wrap gap-1.5">
            <ClayButton type="button" size="sm" disabled={busy} onClick={() => void handleSaveDraft()}>
              <Save className="h-3.5 w-3.5" /> Save Draft
            </ClayButton>
            <ClayButton
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => void handleWorkflow("submit_review")}
            >
              <Send className="h-3.5 w-3.5" /> Review
            </ClayButton>
            <ClayButton
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => void handleWorkflow("publish")}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Publish
            </ClayButton>
          </div>
        </div>
      </ClayCard>

      {errorMsg && (
        <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs font-semibold text-[#DB5262]">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="p-3 rounded-[14px] bg-[#239B76]/10 border border-[#239B76]/30 text-xs font-semibold text-[#239B76]">
          {statusMsg}
        </div>
      )}

      {/* 3-Panel Visual Builder */}
      <div className="grid xl:grid-cols-12 gap-4">
        {/* LEFT PANEL: Tabs & Component Library */}
        <ClayCard className="xl:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#142B50]">Tabs & Structure</h3>
            <ClayButton type="button" size="sm" variant="secondary" onClick={handleAddTab}>
              <Plus className="h-3.5 w-3.5" /> Tab
            </ClayButton>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {validation.parsed?.layout.tabs
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((tab) => (
                <div
                  key={tab.id}
                  onClick={() => setSelectedTabId(tab.id)}
                  className={`p-2.5 rounded-[12px] border text-xs cursor-pointer flex items-center justify-between gap-2 ${
                    selectedTabId === tab.id
                      ? "border-[#7357D9] bg-[#F0ECFF]/60"
                      : "border-[#E8EBF3] bg-[#F8F9FD]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#142B50] truncate">{tab.title}</p>
                    <p className="text-[10px] text-[#78849A]">
                      #{tab.id} · {tab.sections.length} sec
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title="Move up"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveTab(tab.id, -1);
                      }}
                      className="p-1 hover:bg-white rounded"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveTab(tab.id, 1);
                      }}
                      className="p-1 hover:bg-white rounded"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Toggle visibility"
                      onClick={(e) => {
                        e.stopPropagation();
                        mutateDoc((doc) => {
                          const target = doc.layout.tabs.find((t) => t.id === tab.id);
                          if (target) target.visible = !target.visible;
                          return doc;
                        });
                      }}
                      className="p-1 hover:bg-white rounded"
                    >
                      {tab.visible ? <Eye className="h-3 w-3 text-[#239B76]" /> : <EyeOff className="h-3 w-3 text-[#78849A]" />}
                    </button>
                    <button
                      type="button"
                      title="Delete tab"
                      onClick={(e) => {
                        e.stopPropagation();
                        mutateDoc((doc) => {
                          if (doc.layout.tabs.length <= 1) return doc;
                          doc.layout.tabs = doc.layout.tabs.filter((t) => t.id !== tab.id);
                          return doc;
                        });
                      }}
                      className="p-1 hover:bg-white rounded text-[#DB5262]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
          </div>

          <div className="pt-3 border-t border-[#E8EBF3] space-y-2">
            <h4 className="text-xs font-extrabold text-[#142B50]">Add Component to Tab</h4>
            <div className="grid grid-cols-2 gap-1.5">
              {APPROVED_COMPONENT_TYPES.map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => handleAddComponent(ct)}
                  className="px-2 py-1.5 text-[11px] font-semibold text-left rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] hover:border-[#7357D9] text-[#142B50] truncate"
                >
                  + {ct}
                </button>
              ))}
            </div>
          </div>
        </ClayCard>

        {/* CENTER PANEL: Live Public Preview */}
        <ClayCard className="xl:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#142B50]">Live Profile Preview</h3>
            <div className="flex items-center gap-1 bg-[#F8F9FD] p-1 rounded-[12px] border border-[#E8EBF3]">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={`p-1.5 rounded-[8px] ${viewport === "desktop" ? "bg-white shadow-sm text-[#7357D9]" : "text-[#78849A]"}`}
                title="Desktop"
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport("tablet")}
                className={`p-1.5 rounded-[8px] ${viewport === "tablet" ? "bg-white shadow-sm text-[#7357D9]" : "text-[#78849A]"}`}
                title="Tablet"
              >
                <Tablet className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={`p-1.5 rounded-[8px] ${viewport === "mobile" ? "bg-white shadow-sm text-[#7357D9]" : "text-[#78849A]"}`}
                title="Mobile"
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            className={`mx-auto transition-all ${
              viewport === "mobile"
                ? "max-w-[360px]"
                : viewport === "tablet"
                  ? "max-w-[640px]"
                  : "w-full"
            }`}
          >
            {validation.parsed ? (
              <DynamicProfileRenderer document={validation.parsed} previewMode />
            ) : (
              <div className="p-6 rounded-[16px] bg-[#DB5262]/10 text-xs text-[#DB5262]">
                Fix JSON errors in the right panel to render live preview.
              </div>
            )}
          </div>
        </ClayCard>

        {/* RIGHT PANEL: JSON Editor, Validation & Version History */}
        <ClayCard className="xl:col-span-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#142B50]">Canonical DRPE JSON</h3>
            <div className="flex gap-1.5">
              <ClayButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (validation.parsed) setJsonText(JSON.stringify(validation.parsed, null, 2));
                }}
              >
                Format
              </ClayButton>
              <ClayButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => void navigator.clipboard?.writeText(jsonText)}
              >
                <Copy className="h-3 w-3" />
              </ClayButton>
              <ClayButton type="button" size="sm" variant="secondary" onClick={handleDownloadJson}>
                <Download className="h-3 w-3" />
              </ClayButton>
              <ClayButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  const tpl = generateDrpeTemplate("complete_profile", {
                    recruitmentId,
                    title: selectedRecruitment?.title ?? "New Recruitment Profile",
                  });
                  setJsonText(JSON.stringify(tpl, null, 2));
                }}
              >
                <Upload className="h-3 w-3" /> Template
              </ClayButton>
            </div>
          </div>

          <input
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            placeholder="Change summary for version history"
            className="w-full px-3 py-1.5 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px]"
          />

          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            rows={16}
            spellCheck={false}
            className="w-full p-3 font-mono text-[11px] bg-[#0C1C35] text-[#F3F5FA] rounded-[14px] border border-[#142B50]"
          />

          <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] text-xs space-y-1">
            <p className="font-bold text-[#142B50]">
              Validation: {validation.valid ? "✅ Valid" : `❌ ${validation.errors.length} Error(s)`} ·{" "}
              {validation.stats.totalTabs} Tabs · {validation.stats.totalSections} Sections ·{" "}
              {validation.stats.totalComponents} Components
            </p>
            {validation.errors.slice(0, 4).map((err, i) => (
              <p key={i} className="text-[11px] text-[#DB5262] font-mono">
                {err.path}: {err.message}
              </p>
            ))}
          </div>

          {versions.length > 0 && (
            <div className="pt-2 border-t border-[#E8EBF3] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#142B50]">
                <History className="h-3.5 w-3.5" />
                Version History ({versions.length})
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] text-[11px]"
                  >
                    <div>
                      <span className="font-bold text-[#142B50]">v{v.versionNumber}</span> ·{" "}
                      <span className="text-[#78849A]">{v.publicationStatus}</span>
                      <p className="text-[10px] text-[#78849A] truncate max-w-[180px]">{v.changeSummary}</p>
                    </div>
                    <ClayButton
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleWorkflow("rollback", v.id)}
                    >
                      <RotateCcw className="h-3 w-3" /> Restore
                    </ClayButton>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ClayCard>
      </div>
    </div>
  );
}
