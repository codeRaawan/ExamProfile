"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CopyPlus, ExternalLink, GitCompare } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import {
  ClayButton,
  ClayCard,
  RecruitmentStatusBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { getPostsForRecruitment } from "@/data/posts";
import { cloneRecruitmentCycle, compareRecruitmentYears } from "@/lib/cms/importer";

export default function StudioYearsPage() {
  const { recruitments, cmsPosts, upsertRecruitment, archiveRecruitment } = useExamProfile();

  const [sourceCycleId, setSourceCycleId] = useState(recruitments[0]?.id ?? "");
  const [targetYear, setTargetYear] = useState(2027);
  const [copyPosts, setCopyPosts] = useState(true);
  const [copyStages, setCopyStages] = useState(true);
  const [copyEligibility, setCopyEligibility] = useState(true);
  const [copySalary, setCopySalary] = useState(true);
  const [cloneMessage, setCloneMessage] = useState<string | null>(null);

  const [compareA, setCompareA] = useState(recruitments[0]?.id ?? "");
  const [compareB, setCompareB] = useState(recruitments[1]?.id ?? "");

  const handleClone = () => {
    const source = recruitments.find((r) => r.id === sourceCycleId);
    if (!source) return;
    const sourcePosts = cmsPosts.filter((p) => p.recruitmentId === source.id);
    const postsToUse = sourcePosts.length > 0 ? sourcePosts : getPostsForRecruitment(source);

    const targetCycleId = `${source.examinationId.replace("exam-", "")}-${targetYear}-clone-${Date.now()
      .toString()
      .slice(-4)}`;

    const { recruitment: cloned } = cloneRecruitmentCycle({
      source,
      sourcePosts: postsToUse,
      targetYear,
      targetCycleId,
      copyPosts,
      copyStages,
      copyEligibilityTemplates: copyEligibility,
      copySalaryStructure: copySalary,
    });

    upsertRecruitment(cloned);
    setCloneMessage(
      `Cloned "${source.title}" into unverified draft "${cloned.title}" (${cloned.id}). Old vacancies, cutoffs, and dates were NOT copied as verified.`
    );
  };

  const comparison = useMemo(() => {
    const recA = recruitments.find((r) => r.id === compareA);
    const recB = recruitments.find((r) => r.id === compareB);
    if (!recA || !recB) return null;
    const postsA = getPostsForRecruitment(recA);
    const postsB = getPostsForRecruitment(recB);
    return compareRecruitmentYears(recA, postsA, recB, postsB);
  }, [recruitments, compareA, compareB]);

  return (
    <StudioShell
      title="Studio · Recruitment Year Manager"
      subtitle="Clone previous cycles safely as unverified drafts and compare recruitment years side-by-side"
    >
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Clone Previous Year */}
        <ClayCard className="lg:col-span-5 space-y-3 text-sm">
          <div className="flex items-center gap-2">
            <CopyPlus className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Clone Previous Year</h2>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#78849A] block mb-1">
              Source Recruitment Cycle
            </label>
            <select
              value={sourceCycleId}
              onChange={(e) => setSourceCycleId(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {recruitments.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.year})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#78849A] block mb-1">Target Year</label>
            <input
              type="number"
              min={2025}
              max={2035}
              value={targetYear}
              onChange={(e) => setTargetYear(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-[#78849A]">Selectable Structural Data to Copy:</p>
            {[
              ["Post Structure (without old vacancies)", copyPosts, setCopyPosts],
              ["Selection Stages", copyStages, setCopyStages],
              ["Eligibility Templates (as Draft)", copyEligibility, setCopyEligibility],
              ["Salary Structure (Unverified Estimate)", copySalary, setCopySalary],
            ].map(([label, val, setter]) => (
              <label key={String(label)} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(val)}
                  onChange={(e) => (setter as (b: boolean) => void)(e.target.checked)}
                  className="accent-[#7357D9]"
                />
                <span>{String(label)}</span>
              </label>
            ))}
          </div>

          <ClayButton variant="primary" size="sm" className="w-full" onClick={handleClone}>
            Clone as Unverified Draft Cycle
          </ClayButton>

          {cloneMessage && (
            <p className="p-3 rounded-[12px] bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold">
              {cloneMessage}
            </p>
          )}
        </ClayCard>

        {/* Year Comparison */}
        <ClayCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <GitCompare className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Year-to-Year Comparison</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <select
              value={compareA}
              onChange={(e) => setCompareA(e.target.value)}
              className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {recruitments.map((r) => (
                <option key={r.id} value={r.id}>
                  Base: {r.title}
                </option>
              ))}
            </select>
            <select
              value={compareB}
              onChange={(e) => setCompareB(e.target.value)}
              className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {recruitments.map((r) => (
                <option key={r.id} value={r.id}>
                  Compare: {r.title}
                </option>
              ))}
            </select>
          </div>

          {comparison && (
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-[#78849A] block">Vacancy Delta</span>
                <span className="text-base font-bold text-[#142B50]">
                  {comparison.vacancyDelta >= 0 ? `+${comparison.vacancyDelta}` : comparison.vacancyDelta}
                </span>
              </div>
              <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-[#78849A] block">Eligibility / Stages Changed</span>
                <span className="font-bold text-[#142B50]">
                  Eligibility: {comparison.eligibilityChanged ? "Yes" : "No"} · Stages:{" "}
                  {comparison.stagesChanged ? "Yes" : "No"}
                </span>
              </div>
              <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-[#78849A] block">Added Posts</span>
                <span>{comparison.addedPosts.join(", ") || "None"}</span>
              </div>
              <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-[#78849A] block">Removed Posts</span>
                <span>{comparison.removedPosts.join(", ") || "None"}</span>
              </div>
            </div>
          )}
        </ClayCard>
      </div>

      {/* Independent Cycles Table */}
      <ClayCard className="overflow-x-auto space-y-3">
        <h2 className="text-base font-bold text-[#142B50]">
          All Independent Recruitment Cycles ({recruitments.length})
        </h2>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
              <th className="pb-2">Cycle</th>
              <th className="pb-2">Year</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Verification</th>
              <th className="pb-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {recruitments.slice(0, 12).map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 font-semibold text-[#142B50]">{r.title}</td>
                <td className="py-2.5">{r.year}</td>
                <td className="py-2.5">
                  <RecruitmentStatusBadge status={r.status} />
                </td>
                <td className="py-2.5">
                  <VerificationBadge status={r.verificationStatus} />
                </td>
                <td className="py-2.5 text-right space-x-2">
                  <Link
                    href={`/jobs/${r.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7357D9] hover:underline"
                  >
                    Preview <ExternalLink className="h-3 w-3" />
                  </Link>
                  {r.status !== "ARCHIVED" && (
                    <button
                      type="button"
                      onClick={() => archiveRecruitment(r.id)}
                      className="text-xs font-semibold text-[#DB5262] hover:underline cursor-pointer"
                    >
                      Archive
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ClayCard>
    </StudioShell>
  );
}
