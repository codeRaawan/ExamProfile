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
  DrpeComponentType,
  DrpeProfileDocument,
} from "../schemas/drpeSchema";
import { validateDrpeDocument } from "../schemas/drpeValidator";
import { buildDrpeFromLegacyRecruitment, generateDrpeTemplate } from "../lib/legacyAdapter";
import {
  addComponentToSection,
  addSectionToTab,
  createCustomTab,
  deleteComponent,
  deleteSection,
  deleteTab,
  duplicateComponent,
  duplicateSection,
  duplicateTab,
  moveComponent,
  moveSection,
  moveTab,
  updateComponentAt,
  updateSectionProps,
  updateTabProps,
} from "../lib/visualTabEditor";
import { DrpePropertiesEditor } from "./DrpePropertiesEditor";
import { DynamicProfileRenderer } from "./DynamicProfileRenderer";

interface VersionItem {
  id: string;
  versionNumber: number;
  changeSummary: string;
  publicationStatus: string;
  verificationStatus: string;
  createdAt: string;
}

export function DrpeProfileBuilder({ initialRecruitmentId }: { initialRecruitmentId?: string }) {
  const { organizations, examinations, recruitments } = useExamProfile();

  const [userSelection, setUserSelection] = useState<{
    orgId?: string;
    examId?: string;
    recruitmentId?: string;
  }>({});

  const initialRec =
    (initialRecruitmentId ? recruitments.find((r) => r.id === initialRecruitmentId) : undefined) ??
    recruitments[0];

  const orgId = userSelection.orgId ?? initialRec?.organizationId ?? organizations[0]?.id ?? "";
  const orgExams = useMemo(
    () => examinations.filter((e) => e.organizationId === orgId),
    [examinations, orgId]
  );
  const examId = userSelection.examId ?? initialRec?.examinationId ?? orgExams[0]?.id ?? "";
  const examCycles = useMemo(
    () => recruitments.filter((r) => r.examinationId === examId),
    [recruitments, examId]
  );
  const recruitmentId =
    userSelection.recruitmentId ?? initialRec?.id ?? examCycles[0]?.id ?? "";

  const setOrgId = (nextOrg: string) =>
    setUserSelection((prev) => ({ ...prev, orgId: nextOrg }));
  const setExamId = (nextExam: string) =>
    setUserSelection((prev) => ({ ...prev, examId: nextExam }));
  const setRecruitmentId = (nextRec: string) =>
    setUserSelection((prev) => ({ ...prev, recruitmentId: nextRec }));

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
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedComponentIndex, setSelectedComponentIndex] = useState<number | null>(null);
  const [rightPanelMode, setRightPanelMode] = useState<"visual" | "json">("visual");
  const [slugError, setSlugError] = useState<string | null>(null);
  const [confirmDeleteTabId, setConfirmDeleteTabId] = useState<string | null>(null);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => jsonText);
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [changeSummary, setChangeSummary] = useState("Updated dynamic profile layout");
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [concurrencyVersion, setConcurrencyVersion] = useState<number | undefined>(undefined);
  const [workflowStatus, setWorkflowStatus] = useState<string>("DRAFT");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validation = useMemo(() => validateDrpeDocument(jsonText), [jsonText]);
  const [lastValidDoc, setLastValidDoc] = useState<DrpeProfileDocument | null>(
    () => validateDrpeDocument(jsonText).parsed
  );

  const handleJsonChange = (nextText: string) => {
    setJsonText(nextText);
    const check = validateDrpeDocument(nextText);
    if (check.valid && check.parsed) {
      setLastValidDoc(check.parsed);
    }
  };

  const activeDoc = validation.parsed ?? lastValidDoc;
  const isDirty = jsonText !== savedSnapshot;

  const activeTab = useMemo(() => {
    if (!activeDoc) return null;
    return activeDoc.layout.tabs.find((t) => t.id === selectedTabId) ?? activeDoc.layout.tabs[0] ?? null;
  }, [activeDoc, selectedTabId]);

  const activeSection = useMemo(() => {
    if (!activeTab) return null;
    return (
      activeTab.sections.find((s) => s.id === selectedSectionId) ?? activeTab.sections[0] ?? null
    );
  }, [activeTab, selectedSectionId]);

  const activeComponent = useMemo(() => {
    if (!activeSection || selectedComponentIndex === null) return null;
    return activeSection.components[selectedComponentIndex] ?? null;
  }, [activeSection, selectedComponentIndex]);

  const latestRecIdRef = React.useRef(recruitmentId);

  const loadFromDb = useCallback(async (recId: string) => {
    setErrorMsg(null);
    const res = await fetch(`/api/admin/drpe/profiles/${encodeURIComponent(recId)}`);
    if (latestRecIdRef.current !== recId) return;
    const data = res.ok ? await res.json() : null;
    if (latestRecIdRef.current !== recId) return;
    if (data?.configuration?.draftConfig) {
      const nextJson = JSON.stringify(data.configuration.draftConfig, null, 2);
      setJsonText(nextJson);
      setLastValidDoc(data.configuration.draftConfig);
      setSavedSnapshot(nextJson);
      setVersions(data.configuration.versions ?? []);
      setConcurrencyVersion(data.configuration.concurrencyVersion);
      setWorkflowStatus(data.configuration.workflowStatus ?? "DRAFT");
    } else {
      const rec = recruitments.find((r) => r.id === recId);
      if (rec) {
        const posts = getPostsForRecruitment(rec);
        const pCuts = POST_CUTOFFS.filter((c) => c.recruitmentId === rec.id);
        const doc = buildDrpeFromLegacyRecruitment(rec, posts, pCuts);
        const nextJson = JSON.stringify(doc, null, 2);
        setJsonText(nextJson);
        setLastValidDoc(doc);
        setSavedSnapshot(nextJson);
        setVersions([]);
        setConcurrencyVersion(undefined);
        setWorkflowStatus("DRAFT");
      }
    }
  }, [recruitments]);

  useEffect(() => {
    latestRecIdRef.current = recruitmentId;
    if (!recruitmentId) return;
    const t = setTimeout(() => {
      void loadFromDb(recruitmentId);
    }, 0);
    return () => clearTimeout(t);
  }, [recruitmentId, loadFromDb]);

  const commitDoc = (next: DrpeProfileDocument) => {
    setLastValidDoc(next);
    setJsonText(JSON.stringify(next, null, 2));
  };

  const mutateDoc = (updater: (doc: DrpeProfileDocument) => DrpeProfileDocument) => {
    if (!activeDoc) return;
    setSlugError(null);
    const next = updater(structuredClone(activeDoc));
    commitDoc(next);
  };

  const handleAddTab = () => {
    if (!activeDoc) return;
    setSlugError(null);
    const { doc, createdTab } = createCustomTab(activeDoc);
    commitDoc(doc);
    setSelectedTabId(createdTab.id);
    setSelectedSectionId(createdTab.sections[0]?.id ?? null);
    setSelectedComponentIndex(createdTab.sections[0]?.components.length ? 0 : null);
    setRightPanelMode("visual");
  };

  const handleMoveTab = (tabId: string, dir: -1 | 1) => {
    mutateDoc((doc) => moveTab(doc, tabId, dir));
  };

  const handleDuplicateTab = (tabId: string) => {
    if (!activeDoc) return;
    const { doc, duplicatedTab } = duplicateTab(activeDoc, tabId);
    commitDoc(doc);
    if (duplicatedTab) {
      setSelectedTabId(duplicatedTab.id);
      setSelectedSectionId(duplicatedTab.sections[0]?.id ?? null);
      setSelectedComponentIndex(null);
    }
  };

  const handleDeleteTab = (tabId: string) => {
    if (!activeDoc) return;
    const { doc, nextSelectedTabId } = deleteTab(activeDoc, tabId);
    commitDoc(doc);
    setConfirmDeleteTabId(null);
    if (selectedTabId === tabId) {
      setSelectedTabId(nextSelectedTabId);
      setSelectedSectionId(null);
      setSelectedComponentIndex(null);
    }
  };

  const handleAddSection = () => {
    if (!activeDoc || !activeTab) return;
    const { doc, createdSection } = addSectionToTab(activeDoc, activeTab.id);
    commitDoc(doc);
    if (createdSection) {
      setSelectedSectionId(createdSection.id);
      setSelectedComponentIndex(null);
    }
  };

  const handleAddComponent = (compType: DrpeComponentType) => {
    if (!activeDoc || !activeTab) return;
    const { doc, sectionId, componentIndex } = addComponentToSection(
      activeDoc,
      activeTab.id,
      activeSection?.id ?? null,
      compType
    );
    commitDoc(doc);
    if (sectionId) setSelectedSectionId(sectionId);
    if (componentIndex >= 0) setSelectedComponentIndex(componentIndex);
    setRightPanelMode("visual");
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
        <ClayCard className="xl:col-span-3 min-w-0 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#142B50]">Tabs & Structure</h3>
            <ClayButton type="button" size="sm" variant="secondary" onClick={handleAddTab}>
              <Plus className="h-3.5 w-3.5" /> Tab
            </ClayButton>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {activeDoc?.layout.tabs
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((tab) => (
                <div
                  key={tab.id}
                  onClick={() => {
                    setSelectedTabId(tab.id);
                    setSelectedSectionId(tab.sections[0]?.id ?? null);
                    setSelectedComponentIndex(null);
                    setSlugError(null);
                    setConfirmDeleteTabId(null);
                  }}
                  className={`p-2.5 rounded-[12px] border text-xs cursor-pointer space-y-1.5 ${
                    activeTab?.id === tab.id
                      ? "border-[#7357D9] bg-[#F0ECFF]/60"
                      : "border-[#E8EBF3] bg-[#F8F9FD]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[#142B50] truncate">{tab.title}</p>
                      <p className="text-[10px] text-[#78849A] truncate">
                        #{tab.id} · /{tab.slug} · {tab.sections.length} sec
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        title="Move tab up"
                        aria-label={`Move tab ${tab.title} up`}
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
                        title="Move tab down"
                        aria-label={`Move tab ${tab.title} down`}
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
                        title="Duplicate tab"
                        aria-label={`Duplicate tab ${tab.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateTab(tab.id);
                        }}
                        className="p-1 hover:bg-white rounded"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Toggle visibility"
                        aria-label={`Toggle visibility for ${tab.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          mutateDoc((doc) => updateTabProps(doc, tab.id, { visible: !tab.visible }).doc);
                        }}
                        className="p-1 hover:bg-white rounded"
                      >
                        {tab.visible ? (
                          <Eye className="h-3 w-3 text-[#239B76]" />
                        ) : (
                          <EyeOff className="h-3 w-3 text-[#78849A]" />
                        )}
                      </button>
                      <button
                        type="button"
                        title="Delete tab"
                        aria-label={`Delete tab ${tab.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteTabId(tab.id);
                        }}
                        className="p-1 hover:bg-white rounded text-[#DB5262]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  {confirmDeleteTabId === tab.id && (
                    <div
                      className="flex items-center justify-between gap-2 pt-1 border-t border-[#E8EBF3]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[10px] font-semibold text-[#DB5262]">Delete this tab?</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteTab(tab.id)}
                          className="px-2 py-0.5 rounded bg-[#DB5262] text-white text-[10px] font-bold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTabId(null)}
                          className="px-2 py-0.5 rounded bg-white border border-[#E8EBF3] text-[10px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>

          {/* Sections in Active Tab */}
          {activeTab && (
            <div className="pt-3 border-t border-[#E8EBF3] space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-[#142B50]">
                  Sections ({activeTab.sections.length})
                </h4>
                <ClayButton type="button" size="sm" variant="secondary" onClick={handleAddSection}>
                  <Plus className="h-3 w-3" /> Section
                </ClayButton>
              </div>

              {activeTab.sections.length === 0 ? (
                <p className="text-[11px] text-[#78849A] p-2 rounded-[10px] bg-[#F8F9FD]">
                  No sections in this tab yet. Click + Section to add one.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {activeTab.sections
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((sec) => (
                      <div
                        key={sec.id}
                        onClick={() => {
                          setSelectedSectionId(sec.id);
                          setSelectedComponentIndex(sec.components.length > 0 ? 0 : null);
                          setConfirmDeleteSectionId(null);
                        }}
                        className={`p-2 rounded-[10px] border text-xs cursor-pointer space-y-1 ${
                          activeSection?.id === sec.id
                            ? "border-[#7357D9] bg-[#F0ECFF]/50"
                            : "border-[#E8EBF3] bg-[#F8F9FD]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#142B50] truncate">{sec.title}</p>
                            <p className="text-[10px] text-[#78849A]">
                              {sec.components.length} component(s)
                            </p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              aria-label={`Move section ${sec.title} up`}
                              onClick={(e) => {
                                e.stopPropagation();
                                mutateDoc((doc) => moveSection(doc, activeTab.id, sec.id, -1));
                              }}
                              className="p-1 hover:bg-white rounded"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move section ${sec.title} down`}
                              onClick={(e) => {
                                e.stopPropagation();
                                mutateDoc((doc) => moveSection(doc, activeTab.id, sec.id, 1));
                              }}
                              className="p-1 hover:bg-white rounded"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Duplicate section ${sec.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!activeDoc) return;
                                const { doc, duplicatedSection } = duplicateSection(
                                  activeDoc,
                                  activeTab.id,
                                  sec.id
                                );
                                commitDoc(doc);
                                if (duplicatedSection) setSelectedSectionId(duplicatedSection.id);
                              }}
                              className="p-1 hover:bg-white rounded"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete section ${sec.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteSectionId(sec.id);
                              }}
                              className="p-1 hover:bg-white rounded text-[#DB5262]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        {confirmDeleteSectionId === sec.id && (
                          <div
                            className="flex items-center justify-between gap-2 pt-1 border-t border-[#E8EBF3]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[10px] font-semibold text-[#DB5262]">Delete section?</span>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!activeDoc) return;
                                  const { doc, nextSelectedSectionId } = deleteSection(
                                    activeDoc,
                                    activeTab.id,
                                    sec.id
                                  );
                                  commitDoc(doc);
                                  setConfirmDeleteSectionId(null);
                                  setSelectedSectionId(nextSelectedSectionId);
                                  setSelectedComponentIndex(null);
                                }}
                                className="px-2 py-0.5 rounded bg-[#DB5262] text-white text-[10px] font-bold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSectionId(null)}
                                className="px-2 py-0.5 rounded bg-white border border-[#E8EBF3] text-[10px]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* Components in Active Section */}
          {activeTab && activeSection && (
            <div className="pt-3 border-t border-[#E8EBF3] space-y-2">
              <h4 className="text-xs font-extrabold text-[#142B50]">
                Components in &ldquo;{activeSection.title}&rdquo; ({activeSection.components.length})
              </h4>
              {activeSection.components.length === 0 ? (
                <p className="text-[11px] text-[#78849A] p-2 rounded-[10px] bg-[#F8F9FD]">
                  This section has no components. Add one below.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {activeSection.components.map((comp, idx) => (
                    <div
                      key={`${activeSection.id}-comp-${idx}`}
                      onClick={() => {
                        setSelectedComponentIndex(idx);
                        setRightPanelMode("visual");
                      }}
                      className={`p-2 rounded-[10px] border text-xs cursor-pointer flex items-center justify-between gap-1 ${
                        selectedComponentIndex === idx
                          ? "border-[#7357D9] bg-[#F0ECFF]/50"
                          : "border-[#E8EBF3] bg-[#F8F9FD]"
                      }`}
                    >
                      <span className="font-semibold text-[#142B50] truncate">
                        #{idx + 1} · {comp.type}
                        {"title" in comp && comp.title ? ` (${comp.title})` : ""}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Move component ${idx + 1} up`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!activeDoc) return;
                            const { doc, nextIndex } = moveComponent(
                              activeDoc,
                              activeTab.id,
                              activeSection.id,
                              idx,
                              -1
                            );
                            commitDoc(doc);
                            setSelectedComponentIndex(nextIndex);
                          }}
                          className="p-1 hover:bg-white rounded"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move component ${idx + 1} down`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!activeDoc) return;
                            const { doc, nextIndex } = moveComponent(
                              activeDoc,
                              activeTab.id,
                              activeSection.id,
                              idx,
                              1
                            );
                            commitDoc(doc);
                            setSelectedComponentIndex(nextIndex);
                          }}
                          className="p-1 hover:bg-white rounded"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Duplicate component ${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!activeDoc) return;
                            const { doc, nextIndex } = duplicateComponent(
                              activeDoc,
                              activeTab.id,
                              activeSection.id,
                              idx
                            );
                            commitDoc(doc);
                            setSelectedComponentIndex(nextIndex);
                          }}
                          className="p-1 hover:bg-white rounded"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete component ${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!activeDoc) return;
                            const { doc, nextIndex } = deleteComponent(
                              activeDoc,
                              activeTab.id,
                              activeSection.id,
                              idx
                            );
                            commitDoc(doc);
                            setSelectedComponentIndex(nextIndex);
                          }}
                          className="p-1 hover:bg-white rounded text-[#DB5262]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-[#E8EBF3] space-y-2">
            <h4 className="text-xs font-extrabold text-[#142B50]">Add Component to Section</h4>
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
        <ClayCard className="xl:col-span-5 min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-[#142B50]">Live Profile Preview</h3>
              {isDirty && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6A23C]/15 text-[#b57918]">
                  Unsaved Draft Changes
                </span>
              )}
            </div>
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

          {!validation.valid && (
            <div className="p-2.5 rounded-[12px] bg-[#E6A23C]/12 border border-[#E6A23C]/30 text-[11px] font-semibold text-[#b57918]">
              Invalid JSON draft detected — Live Preview and Visual Editor are preserving the last valid configuration.
            </div>
          )}

          <div
            className={`mx-auto transition-all ${
              viewport === "mobile"
                ? "max-w-[360px]"
                : viewport === "tablet"
                  ? "max-w-[640px]"
                  : "w-full"
            }`}
          >
            {activeDoc ? (
              <DynamicProfileRenderer
                document={activeDoc}
                previewMode
                activeTabId={activeTab?.id}
                onTabChange={(id) => {
                  setSelectedTabId(id);
                  setSelectedSectionId(null);
                  setSelectedComponentIndex(null);
                }}
              />
            ) : (
              <div className="p-6 rounded-[16px] bg-[#DB5262]/10 text-xs text-[#DB5262]">
                Fix JSON errors in the right panel to render live preview.
              </div>
            )}
          </div>
        </ClayCard>

        {/* RIGHT PANEL: Visual Properties Editor, Canonical JSON & Version History */}
        <ClayCard className="xl:col-span-4 min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-[#F8F9FD] p-1 rounded-[12px] border border-[#E8EBF3]">
              <button
                type="button"
                onClick={() => setRightPanelMode("visual")}
                className={`px-2.5 py-1 rounded-[8px] text-xs font-bold ${
                  rightPanelMode === "visual"
                    ? "bg-white shadow-sm text-[#7357D9]"
                    : "text-[#78849A]"
                }`}
              >
                Visual Editor
              </button>
              <button
                type="button"
                onClick={() => setRightPanelMode("json")}
                className={`px-2.5 py-1 rounded-[8px] text-xs font-bold ${
                  rightPanelMode === "json"
                    ? "bg-white shadow-sm text-[#7357D9]"
                    : "text-[#78849A]"
                }`}
              >
                Canonical JSON
              </button>
            </div>

            {rightPanelMode === "json" && (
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
            )}
          </div>

          <input
            aria-label="Change summary for version history"
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            placeholder="Change summary for version history"
            className="w-full px-3 py-1.5 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px]"
          />

          {rightPanelMode === "visual" ? (
            <DrpePropertiesEditor
              tab={activeTab}
              section={activeSection}
              component={activeComponent}
              componentIndex={selectedComponentIndex}
              slugError={slugError}
              onUpdateTab={(patch) => {
                if (!activeDoc || !activeTab) return;
                const result = updateTabProps(activeDoc, activeTab.id, patch);
                if (result.error) {
                  setSlugError(result.error);
                  return;
                }
                setSlugError(null);
                commitDoc(result.doc);
              }}
              onUpdateSection={(patch) => {
                if (!activeDoc || !activeTab || !activeSection) return;
                commitDoc(updateSectionProps(activeDoc, activeTab.id, activeSection.id, patch));
              }}
              onUpdateComponent={(updated) => {
                if (
                  !activeDoc ||
                  !activeTab ||
                  !activeSection ||
                  selectedComponentIndex === null
                ) {
                  return;
                }
                commitDoc(
                  updateComponentAt(
                    activeDoc,
                    activeTab.id,
                    activeSection.id,
                    selectedComponentIndex,
                    updated
                  )
                );
              }}
            />
          ) : (
            <textarea
              aria-label="Canonical DRPE JSON"
              value={jsonText}
              onChange={(e) => handleJsonChange(e.target.value)}
              rows={16}
              spellCheck={false}
              className="w-full p-3 font-mono text-[11px] bg-[#0C1C35] text-[#F3F5FA] rounded-[14px] border border-[#142B50]"
            />
          )}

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
