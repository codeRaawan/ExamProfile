"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  CopyPlus,
  Edit3,
  ExternalLink,
  FileJson,
  Plus,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  ClayButton,
  ClayCard,
  RecruitmentStatusBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { cloneRecruitmentCycle } from "@/lib/cms/importer";
import { getPostsForRecruitment } from "@/data/posts";
import { Recruitment, RecruitmentStatus } from "@/types/examprofile";

let cycleCloneSeq = 0;
function nextCycleCloneSeq() {
  cycleCloneSeq += 1;
  return cycleCloneSeq;
}

function AdminRecruitmentsContent() {
  const searchParams = useSearchParams();
  const {
    organizations,
    examinations,
    recruitments,
    cmsPosts,
    cmsWorkflowStates,
    upsertRecruitment,
    archiveRecruitment,
    recordAuditLog,
    profile,
  } = useExamProfile();

  const [selectedOrgId, setSelectedOrgId] = useState(
    searchParams.get("org") ?? "ALL"
  );
  const [selectedExamId, setSelectedExamId] = useState(
    searchParams.get("exam") ?? "ALL"
  );

  const [newTitle, setNewTitle] = useState("");
  const [newYear, setNewYear] = useState(2027);
  const [newAdvt, setNewAdvt] = useState("DEMO/2027-01");
  const [newStatus, setNewStatus] = useState<RecruitmentStatus>("UPCOMING");
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredExams = useMemo(
    () =>
      selectedOrgId === "ALL"
        ? examinations
        : examinations.filter((e) => e.organizationId === selectedOrgId),
    [examinations, selectedOrgId]
  );

  const filteredCycles = useMemo(() => {
    return recruitments.filter((r) => {
      if (selectedOrgId !== "ALL" && r.organizationId !== selectedOrgId) return false;
      if (selectedExamId !== "ALL" && r.examinationId !== selectedExamId) return false;
      return true;
    });
  }, [recruitments, selectedOrgId, selectedExamId]);

  const handleCreateCycle = (e: React.FormEvent) => {
    e.preventDefault();
    const targetExam =
      examinations.find((ex) => ex.id === selectedExamId) ?? filteredExams[0] ?? examinations[0];
    if (!targetExam || !newTitle.trim()) return;

    const id = `rec-${targetExam.slug}-${newYear}-${Date.now().toString().slice(-4)}`;
    const newRec: Recruitment = {
      id,
      slug: id,
      title: newTitle.trim(),
      year: newYear,
      advtNumber: newAdvt.trim() || `DRAFT/${newYear}`,
      examinationId: targetExam.id,
      organizationId: targetExam.organizationId,
      category: targetExam.category,
      department: "Concerned Department",
      state: "All India",
      status: newStatus,
      totalVacancies: 0,
      payLevel: "Level 6",
      basicPay: 35400,
      estimatedGross: 0,
      estimatedInHand: 0,
      applicationFeeGen: 100,
      applicationFeeRes: 0,
      notificationDate: `${newYear}-01-01`,
      applicationStart: `${newYear}-01-10`,
      applicationEnd: `${newYear}-02-10`,
      examDateText: "TBA",
      summary: `Recruitment cycle ${newYear} for ${targetExam.shortName}.`,
      isDemoData: true,
      verificationStatus: "UNVERIFIED",
      vacancies: [],
      eligibilityRules: [],
      stages: [],
      dates: [],
      cutoffs: [],
      sources: [],
      notifications: [],
    };

    upsertRecruitment(newRec);
    recordAuditLog({
      actorId: profile.email,
      actorRole: "ADMIN",
      action: "CREATE_RECRUITMENT_CYCLE",
      entityType: "RecruitmentCycle",
      entityId: id,
      detail: `Created ${newRec.title} under ${targetExam.shortName}`,
    });
    setNewTitle("");
    setFeedback(`Created "${newRec.title}". Click Open Editor to manage all 11 sections.`);
  };

  const handleCloneCycle = (source: Recruitment) => {
    const sourcePosts = cmsPosts.filter((p) => p.recruitmentId === source.id);
    const postsToUse = sourcePosts.length > 0 ? sourcePosts : getPostsForRecruitment(source);
    const targetYear = source.year + 1;
    const targetCycleId = `${source.examinationId.replace("exam-", "")}-${targetYear}-clone-${nextCycleCloneSeq()}`;

    const { recruitment: cloned } = cloneRecruitmentCycle({
      source,
      sourcePosts: postsToUse,
      targetYear,
      targetCycleId,
      copyPosts: true,
      copyStages: true,
      copyEligibilityTemplates: true,
      copySalaryStructure: true,
    });

    upsertRecruitment(cloned);
    recordAuditLog({
      actorId: profile.email,
      actorRole: "ADMIN",
      action: "CLONE_RECRUITMENT_CYCLE",
      entityType: "RecruitmentCycle",
      entityId: cloned.id,
      detail: `Cloned ${source.title} into unverified draft ${cloned.title}`,
    });
    setFeedback(`Cloned "${source.title}" into unverified draft "${cloned.title}".`);
  };

  return (
    <AdminShell
      title="Admin · Recruitment Management"
      subtitle="Step 3 of Hierarchy: Filter Organisation → Examination → Cycle and open the 11-section Recruitment Editor"
    >
      {/* Hierarchical Filter Bar */}
      <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <div>
            <span className="text-[11px] font-semibold text-[#78849A] block mb-1">
              1. Organisation
            </span>
            <select
              aria-label="Filter by organisation"
              value={selectedOrgId}
              onChange={(e) => {
                setSelectedOrgId(e.target.value);
                setSelectedExamId("ALL");
              }}
              className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] font-semibold"
            >
              <option value="ALL">All Organisations</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.shortName} — {o.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="text-[11px] font-semibold text-[#78849A] block mb-1">
              2. Examination
            </span>
            <select
              aria-label="Filter by examination"
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] font-semibold"
            >
              <option value="ALL">All Examinations</option>
              {filteredExams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.shortName} — {ex.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <span className="text-xs font-bold text-[#7357D9]">
          {filteredCycles.length} Recruitment Cycle(s)
        </span>
      </ClayCard>

      {feedback && (
        <div className="p-3 rounded-[16px] bg-[#F0ECFF] border border-[#7357D9]/25 text-xs font-semibold text-[#142B50]">
          {feedback}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <ClayCard className="lg:col-span-4 space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">Create New Recruitment Year</h2>
          <form onSubmit={handleCreateCycle} className="space-y-2.5 text-sm">
            <input
              type="text"
              required
              placeholder="Cycle Title (e.g., SSC CGL 2027)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={newYear}
                onChange={(e) => setNewYear(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
              />
              <input
                type="text"
                placeholder="Advt Number"
                value={newAdvt}
                onChange={(e) => setNewAdvt(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
              />
            </div>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as RecruitmentStatus)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
            >
              <option value="UPCOMING">Upcoming</option>
              <option value="ACTIVE">Active</option>
              <option value="CLOSED">Closed</option>
            </select>
            <ClayButton type="submit" variant="primary" size="sm" className="w-full">
              <Plus className="h-4 w-4" /> Create Cycle
            </ClayButton>
          </form>
        </ClayCard>

        <ClayCard className="lg:col-span-8 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-2">Recruitment Cycle</th>
                <th className="pb-2">Status / Workflow</th>
                <th className="pb-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {filteredCycles.map((r) => {
                const wf = cmsWorkflowStates[r.id] ?? "DRAFT";
                return (
                  <tr key={r.id}>
                    <td className="py-3 pr-3">
                      <Link
                        href={`/admin/recruitments/${r.id}`}
                        className="font-bold text-[#142B50] hover:text-[#7357D9]"
                      >
                        {r.title}
                      </Link>
                      <p className="text-[11px] font-mono text-[#78849A]">
                        {r.advtNumber} · {r.year}
                      </p>
                    </td>
                    <td className="py-3 pr-3 space-y-1">
                      <div className="flex flex-wrap gap-1.5">
                        <RecruitmentStatusBadge status={r.status} />
                        <VerificationBadge status={r.verificationStatus} />
                      </div>
                      <span className="text-[10px] font-mono text-[#7357D9] block">
                        Workflow: {wf}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <Link
                        href={`/admin/recruitments/${r.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold"
                      >
                        <Edit3 className="h-3 w-3" /> Open Editor
                      </Link>
                      <Link
                        href={`/admin/studio/import?org=${r.organizationId}&exam=${r.examinationId}&cycle=${r.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#142B50] hover:text-[#7357D9]"
                      >
                        <FileJson className="h-3.5 w-3.5" /> JSON
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCloneCycle(r)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#78849A] hover:text-[#142B50] cursor-pointer"
                      >
                        <CopyPlus className="h-3.5 w-3.5" /> Clone
                      </button>
                      <Link
                        href={`/jobs/${r.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#239B76] hover:underline"
                      >
                        Public <ExternalLink className="h-3 w-3" />
                      </Link>
                      {r.status !== "ARCHIVED" && (
                        <button
                          type="button"
                          onClick={() => archiveRecruitment(r.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#DB5262] hover:underline cursor-pointer"
                        >
                          <Archive className="h-3 w-3" />
                        </button>
                      )}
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

export default function AdminRecruitmentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading cycles...</div>}>
      <AdminRecruitmentsContent />
    </Suspense>
  );
}
