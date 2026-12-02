"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CopyPlus, Edit3, Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { Examination, RecruitmentCategory } from "@/types/examprofile";

let examCloneSeq = 0;
function nextExamCloneId() {
  examCloneSeq += 1;
  return examCloneSeq;
}

function AdminExamsContent() {
  const searchParams = useSearchParams();
  const {
    examinations,
    organizations,
    recruitments,
    addExamination,
    updateExamination,
    recordAuditLog,
    profile,
  } = useExamProfile();

  const initialOrg = searchParams.get("org") ?? organizations[0]?.id ?? "";
  const [selectedOrgId, setSelectedOrgId] = useState<string>(initialOrg);
  const [editingExam, setEditingExam] = useState<Examination | null>(null);

  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState<RecruitmentCategory>("SSC");
  const [examUrl, setExamUrl] = useState("");
  const [frequency, setFrequency] = useState("Annual");
  const [languageAvailability, setLanguageAvailability] = useState("English / Hindi");

  const orgExams = useMemo(
    () =>
      selectedOrgId === "ALL"
        ? examinations
        : examinations.filter((e) => e.organizationId === selectedOrgId),
    [examinations, selectedOrgId]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortName.trim()) return;
    const normSlug = (slug || shortName)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-");

    if (editingExam) {
      updateExamination({
        ...editingExam,
        name: name.trim(),
        shortName: shortName.trim(),
        slug: normSlug,
        category,
        organizationId:
          selectedOrgId === "ALL" ? editingExam.organizationId : selectedOrgId,
        examUrl: examUrl.trim() || undefined,
        frequency,
        languageAvailability,
      });
      setEditingExam(null);
    } else {
      const id = `exam-${Date.now()}`;
      addExamination({
        id,
        slug: normSlug,
        name: name.trim(),
        shortName: shortName.trim(),
        category,
        organizationId:
          selectedOrgId === "ALL" ? organizations[0]?.id ?? "org-ssc" : selectedOrgId,
        examUrl: examUrl.trim() || undefined,
        frequency,
        languageAvailability,
        isActive: true,
        description: "Managed examination template.",
      });
      recordAuditLog({
        actorId: profile.email,
        actorRole: "ADMIN",
        action: "CREATE_EXAMINATION",
        entityType: "Examination",
        entityId: id,
        detail: `Created examination ${shortName.trim()} under ${selectedOrgId}`,
      });
    }
    setName("");
    setShortName("");
    setSlug("");
  };

  const handleCloneExam = (src: Examination) => {
    const seq = nextExamCloneId();
    const id = `exam-clone-${seq}`;
    addExamination({
      ...src,
      id,
      slug: `${src.slug}-copy-${seq}`,
      shortName: `${src.shortName} (Copy)`,
      name: `${src.name} (Structure Clone)`,
    });
    recordAuditLog({
      actorId: profile.email,
      actorRole: "ADMIN",
      action: "CLONE_EXAMINATION",
      entityType: "Examination",
      entityId: id,
      detail: `Cloned examination structure from ${src.shortName}`,
    });
  };

  return (
    <AdminShell
      title="Admin · Examinations"
      subtitle="Step 2 of Hierarchy: Select an Organisation to view, create, edit, or clone its Examinations"
    >
      <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-[#142B50]">Selected Organisation:</label>
          <select
            aria-label="Filter examinations by organisation"
            value={selectedOrgId}
            onChange={(e) => setSelectedOrgId(e.target.value)}
            className="px-3.5 py-2 text-sm font-semibold bg-[#F8F9FD] border border-[#E8EBF3]"
          >
            <option value="ALL">All Organisations</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.shortName} — {o.name}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs font-semibold text-[#7357D9]">
          Showing {orgExams.length} Examination(s)
        </span>
      </ClayCard>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <ClayCard className="lg:col-span-4 space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            {editingExam ? `Edit: ${editingExam.shortName}` : "Create Examination"}
          </h2>
          <form onSubmit={handleSave} className="space-y-2.5 text-sm">
            <input
              type="text"
              required
              placeholder="Examination Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Short (e.g., SSC CPO)"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
              />
              <input
                type="text"
                placeholder="Slug (e.g., ssc-cpo)"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] font-mono text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecruitmentCategory)}
                className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
              >
                <option value="SSC">SSC</option>
                <option value="UPSC">UPSC</option>
                <option value="BPSC">BPSC</option>
                <option value="RAILWAY">Railway</option>
                <option value="BANKING">Banking</option>
                <option value="BIHAR_STATE">Bihar State</option>
                <option value="OTHER_STATE_PSC">Other State PSC</option>
                <option value="DEFENCE">Defence</option>
                <option value="TEACHING">Teaching</option>
                <option value="PSU">PSU</option>
              </select>
              <input
                type="text"
                placeholder="Frequency"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Languages (e.g., English / Hindi)"
              value={languageAvailability}
              onChange={(e) => setLanguageAvailability(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
            />
            <input
              type="url"
              placeholder="Official Exam URL (Optional)"
              value={examUrl}
              onChange={(e) => setExamUrl(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
            />
            <ClayButton type="submit" variant="primary" size="sm" className="w-full">
              <Plus className="h-4 w-4" />
              {editingExam ? "Save Examination" : "Create Examination"}
            </ClayButton>
          </form>
        </ClayCard>

        <ClayCard className="lg:col-span-8 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-2">Examination</th>
                <th className="pb-2">Category</th>
                <th className="pb-2">Cycles</th>
                <th className="pb-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {orgExams.map((ex) => {
                const cycleCount = recruitments.filter((r) => r.examinationId === ex.id).length;
                return (
                  <tr key={ex.id}>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-[#142B50]">{ex.shortName}</p>
                      <p className="text-xs text-[#78849A]">{ex.name}</p>
                    </td>
                    <td className="py-3 pr-3 text-xs text-[#78849A]">{ex.category}</td>
                    <td className="py-3 pr-3 font-bold text-[#7357D9]">{cycleCount}</td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExam(ex);
                          setName(ex.name);
                          setShortName(ex.shortName);
                          setSlug(ex.slug);
                          setCategory(ex.category);
                          setFrequency(ex.frequency);
                          setExamUrl(ex.examUrl ?? "");
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#142B50] hover:text-[#7357D9] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCloneExam(ex)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#78849A] hover:text-[#142B50] cursor-pointer"
                      >
                        <CopyPlus className="h-3.5 w-3.5" /> Clone
                      </button>
                      <Link
                        href={`/admin/recruitments?org=${ex.organizationId}&exam=${ex.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#7357D9] hover:underline"
                      >
                        Cycles <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ClayCard>
      </div>
    </AdminShell>
  );
}

export default function AdminExamsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading examinations...</div>}>
      <AdminExamsContent />
    </Suspense>
  );
}
