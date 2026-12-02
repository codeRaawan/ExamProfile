"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileJson,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  ClayButton,
  ClayCard,
  RecruitmentStatusBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { PublishingWorkflowState } from "@/lib/cms/schema";
import {
  Recruitment,
  RecruitmentNotificationType,
  RecruitmentStatus,
  VerificationStatus,
} from "@/types/examprofile";

const SECTIONS = [
  { key: "A", label: "Overview" },
  { key: "B", label: "Notification & Documents" },
  { key: "C", label: "Important Dates" },
  { key: "D", label: "Vacancies" },
  { key: "E", label: "Posts & Salary" },
  { key: "F", label: "Eligibility Rules" },
  { key: "G", label: "Selection Process" },
  { key: "H", label: "Cutoffs" },
  { key: "I", label: "Syllabus" },
  { key: "J", label: "Official Sources" },
  { key: "K", label: "Additional Information" },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

function CentralizedEditorContent({ id }: { id: string }) {
  const {
    recruitments,
    organizations,
    examinations,
    cmsWorkflowStates,
    upsertRecruitment,
    setCycleWorkflowState,
    recordAuditLog,
    profile,
  } = useExamProfile();

  const sourceRec = recruitments.find((r) => r.id === id || r.slug === id);
  const [draft, setDraft] = useState<Recruitment | null>(sourceRec ?? null);
  const [activeSection, setActiveSection] = useState<SectionKey>("A");
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);

  // Add notification sub-form
  const [notifTitle, setNotifTitle] = useState("");
  const [notifNumber, setNotifNumber] = useState("");
  const [notifType, setNotifType] = useState<RecruitmentNotificationType>("CORRIGENDUM");
  const [notifDate, setNotifDate] = useState("2026-12-02");
  const [notifUrl, setNotifUrl] = useState("https://ssc.gov.in");

  // Unsaved-change browser guard
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // Autosave after 1.5s of inactivity when dirty
  useEffect(() => {
    if (!dirty || !draft) return;
    const timer = setTimeout(() => {
      upsertRecruitment(draft);
      setDirty(false);
      setLastSavedAt(new Date().toLocaleTimeString());
    }, 1500);
    return () => clearTimeout(timer);
  }, [dirty, draft, upsertRecruitment]);

  if (!draft) {
    return (
      <AdminShell title="Recruitment Editor">
        <ClayCard className="p-8 text-center space-y-3">
          <p className="text-sm font-bold text-[#142B50]">Recruitment cycle not found.</p>
          <Link href="/admin/recruitments">
            <ClayButton variant="primary" size="sm">Back to Recruitment Management</ClayButton>
          </Link>
        </ClayCard>
      </AdminShell>
    );
  }

  const org = organizations.find((o) => o.id === draft.organizationId);
  const exam = examinations.find((e) => e.id === draft.examinationId);
  const wfState: PublishingWorkflowState = cmsWorkflowStates[draft.id] ?? "DRAFT";

  const updateDraft = (patch: Partial<Recruitment>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setDirty(true);
  };

  const handleManualSave = () => {
    upsertRecruitment(draft);
    setDirty(false);
    setLastSavedAt(new Date().toLocaleTimeString());
    recordAuditLog({
      actorId: profile.email,
      actorRole: "ADMIN",
      action: "SAVE_RECRUITMENT_DRAFT",
      entityType: "RecruitmentCycle",
      entityId: draft.id,
      detail: `Saved section ${activeSection} for ${draft.title}`,
    });
  };

  const handleWorkflowTransition = (nextState: PublishingWorkflowState) => {
    if (nextState === "PUBLISHED" && draft.verificationStatus !== "VERIFIED") {
      alert("High-impact data requires VERIFIED status before publishing.");
      return;
    }
    setCycleWorkflowState(draft.id, nextState);
    recordAuditLog({
      actorId: profile.email,
      actorRole: "VERIFIER",
      action: `WORKFLOW_${nextState}`,
      entityType: "RecruitmentCycle",
      entityId: draft.id,
      detail: `Transitioned ${draft.title} to ${nextState}`,
    });
  };

  const handleDownloadContextualTemplate = () => {
    const template = {
      schema_version: "2.0",
      entity_type: "recruitment_cycle",
      examination_id: draft.examinationId,
      recruitment_cycle_id: draft.id,
      workflow_state: wfState,
      recruitment: {
        slug: draft.slug,
        title: draft.title,
        year: draft.year,
        advt_number: draft.advtNumber,
        organization_id: draft.organizationId,
        category: draft.category,
        department: draft.department,
        state: draft.state,
        status: draft.status,
        total_vacancies: draft.totalVacancies,
        application_start: draft.applicationStart,
        application_end: draft.applicationEnd,
        summary: draft.summary,
        verification_status: draft.verificationStatus,
      },
    };
    const blob = new Blob([JSON.stringify(template, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${draft.slug}-context-template.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sectionDone: Record<SectionKey, boolean> = {
    A: Boolean(draft.title && draft.advtNumber && draft.summary),
    B: (draft.notifications?.length ?? 0) > 0 || draft.sources.length > 0,
    C: draft.dates.length > 0,
    D: draft.vacancies.length > 0,
    E: draft.basicPay > 0,
    F: draft.eligibilityRules.length > 0,
    G: draft.stages.length > 0,
    H: draft.cutoffs.length > 0,
    I: true,
    J: draft.sources.length > 0,
    K: Boolean(draft.additionalInfo),
  };

  return (
    <AdminShell
      title={`Editor · ${draft.title}`}
      subtitle={`${org?.shortName ?? ""} → ${exam?.shortName ?? ""} → ${draft.year}`}
    >
      {/* Persistent Context Header */}
      <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/admin/recruitments"
              className="inline-flex items-center gap-1 font-semibold text-[#78849A] hover:text-[#142B50]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Cycles
            </Link>
            <span>·</span>
            <span className="font-bold text-[#142B50]">{org?.name}</span>
            <span>→</span>
            <span className="font-bold text-[#7357D9]">{exam?.shortName}</span>
            <span>→</span>
            <span className="font-mono">{draft.year}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RecruitmentStatusBadge status={draft.status} />
            <VerificationBadge status={draft.verificationStatus} />
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#F0ECFF] text-[#7357D9]">
              {wfState}
            </span>
            <span className="text-xs text-[#78849A]">
              {dirty ? "Unsaved changes (autosaving...)" : lastSavedAt ? `Saved at ${lastSavedAt}` : "Synced"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ClayButton variant="secondary" size="sm" onClick={handleDownloadContextualTemplate}>
            <Download className="h-3.5 w-3.5" /> JSON Template
          </ClayButton>
          <Link
            href={`/admin/studio/import?org=${draft.organizationId}&exam=${draft.examinationId}&cycle=${draft.id}`}
          >
            <ClayButton variant="secondary" size="sm">
              <FileJson className="h-3.5 w-3.5" /> Import JSON
            </ClayButton>
          </Link>
          <ClayButton variant="secondary" size="sm" onClick={() => setShowPreview((p) => !p)}>
            <Eye className="h-3.5 w-3.5" /> {showPreview ? "Hide Preview" : "Live Preview"}
          </ClayButton>
          <ClayButton variant="primary" size="sm" onClick={handleManualSave}>
            <Save className="h-3.5 w-3.5" /> Save Draft
          </ClayButton>
        </div>
      </ClayCard>

      {/* 3-Panel Centralized Workspace */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: 11-Section Navigation */}
        <ClayCard className="lg:col-span-3 p-3 space-y-1.5">
          <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#78849A]">
            Recruitment Sections
          </p>
          {SECTIONS.map((sec) => {
            const active = activeSection === sec.key;
            const done = sectionDone[sec.key];
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => setActiveSection(sec.key)}
                className={`w-full text-left px-3 py-2 rounded-[12px] text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                  active ? "clay-inset-violet text-[#7357D9]" : "hover:bg-[#F3F5FA] text-[#142B50]"
                }`}
              >
                <span>
                  {sec.key}. {sec.label}
                </span>
                <span className={done ? "text-[#239B76]" : "text-[#78849A]"}>
                  {done ? "✓" : "○"}
                </span>
              </button>
            );
          })}

          <div className="pt-3 border-t border-[#E8EBF3] space-y-1.5">
            <p className="px-2 text-[11px] font-bold uppercase text-[#78849A]">Publishing</p>
            <ClayButton
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => handleWorkflowTransition("PENDING_VERIFICATION")}
            >
              Submit for Verification
            </ClayButton>
            <ClayButton
              variant="primary"
              size="sm"
              className="w-full"
              onClick={() => handleWorkflowTransition("PUBLISHED")}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Publish Cycle
            </ClayButton>
          </div>
        </ClayCard>

        {/* CENTER: Active Section Editor */}
        <ClayCard className={`${showPreview ? "lg:col-span-5" : "lg:col-span-9"} space-y-4 text-sm`}>
          {activeSection === "A" && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#142B50]">A. Overview</h2>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                placeholder="Recruitment Title"
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={draft.advtNumber}
                  onChange={(e) => updateDraft({ advtNumber: e.target.value })}
                  placeholder="Advt Number"
                  className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                />
                <select
                  value={draft.status}
                  onChange={(e) => updateDraft({ status: e.target.value as RecruitmentStatus })}
                  className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                >
                  <option value="UPCOMING">UPCOMING</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="CLOSED">CLOSED</option>
                  <option value="RESULT_ANNOUNCED">RESULT_ANNOUNCED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <select
                value={draft.verificationStatus}
                onChange={(e) =>
                  updateDraft({ verificationStatus: e.target.value as VerificationStatus })
                }
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
              >
                <option value="VERIFIED">VERIFIED</option>
                <option value="UNVERIFIED">UNVERIFIED</option>
                <option value="ILLUSTRATIVE_DEMO">ILLUSTRATIVE_DEMO</option>
              </select>
              <textarea
                rows={4}
                value={draft.summary}
                onChange={(e) => updateDraft({ summary: e.target.value })}
                className="w-full p-3 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
              />
            </div>
          )}

          {activeSection === "B" && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#142B50]">
                B. Notifications & Linked Documents
              </h2>
              <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2 text-xs">
                <input
                  type="text"
                  placeholder="Notice Title (e.g., Corrigendum I — Vacancy Revision)"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E8EBF3]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Notice Number"
                    value={notifNumber}
                    onChange={(e) => setNotifNumber(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#E8EBF3]"
                  />
                  <select
                    value={notifType}
                    onChange={(e) => setNotifType(e.target.value as RecruitmentNotificationType)}
                    className="px-3 py-2 bg-white border border-[#E8EBF3]"
                  >
                    <option value="ORIGINAL">Original Notification</option>
                    <option value="CORRIGENDUM">Corrigendum</option>
                    <option value="VACANCY_REVISION">Vacancy Revision</option>
                    <option value="EXTENSION">Application Extension</option>
                    <option value="EXAM_SCHEDULE">Exam Schedule</option>
                    <option value="ADMIT_CARD">Admit Card Notice</option>
                    <option value="ANSWER_KEY">Answer Key Notice</option>
                    <option value="RESULT">Result Notice</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={notifDate}
                    onChange={(e) => setNotifDate(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#E8EBF3]"
                  />
                  <input
                    type="url"
                    value={notifUrl}
                    onChange={(e) => setNotifUrl(e.target.value)}
                    placeholder="Official PDF URL"
                    className="px-3 py-2 bg-white border border-[#E8EBF3]"
                  />
                </div>
                <ClayButton
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    if (!notifTitle.trim()) return;
                    const next = [
                      ...(draft.notifications ?? []),
                      {
                        id: `rn-${Date.now()}`,
                        title: notifTitle.trim(),
                        notificationNumber: notifNumber.trim() || "N/A",
                        notificationType: notifType,
                        publicationDate: notifDate,
                        pdfUrl: notifUrl,
                        sourceName: org?.shortName ?? "Official",
                        verificationStatus: "UNVERIFIED" as const,
                      },
                    ];
                    updateDraft({ notifications: next });
                    setNotifTitle("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Notification
                </ClayButton>
              </div>

              <div className="space-y-2 text-xs">
                {(draft.notifications ?? []).map((n) => (
                  <div
                    key={n.id}
                    className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-[#142B50]">{n.title}</p>
                      <p className="text-[#78849A]">
                        {n.notificationType} · {n.publicationDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          notifications: (draft.notifications ?? []).filter((x) => x.id !== n.id),
                        })
                      }
                      className="text-[#DB5262] p-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "C" && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#142B50]">C. Important Dates</h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[#78849A] block mb-1">Application Start</label>
                  <input
                    type="date"
                    value={draft.applicationStart}
                    onChange={(e) => updateDraft({ applicationStart: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                  />
                </div>
                <div>
                  <label className="text-[#78849A] block mb-1">Application End</label>
                  <input
                    type="date"
                    value={draft.applicationEnd}
                    onChange={(e) => updateDraft({ applicationEnd: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                  />
                </div>
              </div>
              <div className="space-y-1.5 text-xs">
                {draft.dates.map((d) => (
                  <div
                    key={d.id}
                    className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex justify-between"
                  >
                    <span className="font-semibold">{d.label}</span>
                    <span className="font-mono text-[#7357D9]">{d.date}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "D" && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#142B50]">D. Vacancies</h2>
              <div className="text-xs">
                <label className="text-[#78849A] block mb-1">Total Vacancies</label>
                <input
                  type="number"
                  min={0}
                  value={draft.totalVacancies}
                  onChange={(e) => updateDraft({ totalVacancies: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                />
              </div>
              <div className="space-y-1.5 text-xs">
                {draft.vacancies.map((v) => (
                  <div
                    key={v.id}
                    className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex justify-between"
                  >
                    <span className="font-semibold">{v.postName}</span>
                    <span className="font-bold text-[#7357D9]">{v.total}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "E" && (
            <div className="space-y-3 text-xs">
              <h2 className="text-base font-bold text-[#142B50]">E. Posts & Salary</h2>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[#78849A] block mb-1">Pay Level</label>
                  <input
                    type="text"
                    value={draft.payLevel}
                    onChange={(e) => updateDraft({ payLevel: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                  />
                </div>
                <div>
                  <label className="text-[#78849A] block mb-1">Basic Pay (₹)</label>
                  <input
                    type="number"
                    value={draft.basicPay}
                    onChange={(e) => updateDraft({ basicPay: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                  />
                </div>
                <div>
                  <label className="text-[#78849A] block mb-1">Est. Gross (₹)</label>
                  <input
                    type="number"
                    value={draft.estimatedGross}
                    onChange={(e) => updateDraft({ estimatedGross: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                  />
                </div>
                <div>
                  <label className="text-[#78849A] block mb-1">Est. In-Hand (₹)</label>
                  <input
                    type="number"
                    value={draft.estimatedInHand}
                    onChange={(e) => updateDraft({ estimatedInHand: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
                  />
                </div>
              </div>
            </div>
          )}

          {(activeSection === "F" ||
            activeSection === "G" ||
            activeSection === "H" ||
            activeSection === "I" ||
            activeSection === "J" ||
            activeSection === "K") && (
            <div className="space-y-3 text-xs">
              <h2 className="text-base font-bold text-[#142B50]">
                {SECTIONS.find((s) => s.key === activeSection)?.key}.{" "}
                {SECTIONS.find((s) => s.key === activeSection)?.label}
              </h2>
              {activeSection === "F" && (
                <p className="text-[#78849A]">
                  {draft.eligibilityRules.length} deterministic rule version(s) attached. Use
                  Context-Aware JSON Import for complex nested AND/OR post rules.
                </p>
              )}
              {activeSection === "G" &&
                draft.stages.map((st) => (
                  <div
                    key={st.id}
                    className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3]"
                  >
                    <strong>
                      {st.order}. {st.name}
                    </strong>{" "}
                    ({st.mode} · {st.totalMarks} marks)
                  </div>
                ))}
              {activeSection === "H" && (
                <p className="text-[#78849A]">
                  {draft.cutoffs.length} historical cutoff records attached to this cycle.
                </p>
              )}
              {activeSection === "I" && (
                <p className="text-[#78849A]">
                  Syllabus hierarchy is mapped from Examination {exam?.shortName}.
                </p>
              )}
              {activeSection === "J" &&
                draft.sources.map((src) => (
                  <div
                    key={src.id}
                    className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex justify-between"
                  >
                    <span>{src.title}</span>
                    <VerificationBadge status={src.status} />
                  </div>
                ))}
              {activeSection === "K" && (
                <textarea
                  rows={4}
                  placeholder="Additional recruitment notes..."
                  value={draft.additionalInfo ?? ""}
                  onChange={(e) => updateDraft({ additionalInfo: e.target.value })}
                  className="w-full p-3 bg-[#F8F9FD] border border-[#E8EBF3]"
                />
              )}
            </div>
          )}
        </ClayCard>

        {/* RIGHT: Live Public Profile Preview */}
        {showPreview && (
          <ClayCard className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#142B50]">Live Public Profile Preview</h2>
              <Link
                href={`/jobs/${draft.slug}`}
                className="text-xs font-semibold text-[#7357D9] hover:underline"
              >
                Full Page →
              </Link>
            </div>
            <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2 text-xs">
              <div className="flex flex-wrap gap-1.5">
                <RecruitmentStatusBadge status={draft.status} />
                <VerificationBadge status={draft.verificationStatus} />
              </div>
              <p className="text-base font-bold text-[#142B50]">{draft.title}</p>
              <p className="text-[#78849A]">
                {draft.advtNumber} · {draft.totalVacancies.toLocaleString("en-IN")} vacancies
              </p>
              <p className="text-[#17243A]">{draft.summary}</p>
              <div className="pt-2 border-t border-[#E8EBF3] grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[#78849A] block">Apply Window</span>
                  <span className="font-semibold">
                    {draft.applicationStart} → {draft.applicationEnd}
                  </span>
                </div>
                <div>
                  <span className="text-[#78849A] block">In-Hand (Est.)</span>
                  <span className="font-bold text-[#239B76]">
                    ₹{draft.estimatedInHand.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </ClayCard>
        )}
      </div>
    </AdminShell>
  );
}

function CentralizedEditorResolver({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolved = use(params);
  return <CentralizedEditorContent id={resolved.id} />;
}

export default function AdminRecruitmentEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading editor...</div>}>
      <CentralizedEditorResolver params={params} />
    </Suspense>
  );
}
