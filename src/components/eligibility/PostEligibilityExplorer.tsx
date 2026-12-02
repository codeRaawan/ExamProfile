"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  XCircle,
} from "lucide-react";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { getPostsForRecruitment } from "@/data/posts";
import { getRuleSpecForRecruitment } from "@/data/eligibilityRuleSpecs";
import { evaluateMultiLevelEligibility } from "@/lib/multiLevelEligibility";
import { MultiLevelOutcome, Recruitment, UserProfile } from "@/types/examprofile";

export function MultiLevelOutcomeBadge({ outcome }: { outcome: MultiLevelOutcome }) {
  const map: Record<
    MultiLevelOutcome,
    { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    ELIGIBLE: {
      label: "Eligible",
      cls: "bg-[#239B76]/12 text-[#239B76] border-[#239B76]/25",
      Icon: CheckCircle2,
    },
    INELIGIBLE: {
      label: "Ineligible",
      cls: "bg-[#DB5262]/12 text-[#DB5262] border-[#DB5262]/25",
      Icon: XCircle,
    },
    NEEDS_INFORMATION: {
      label: "Needs Information",
      cls: "bg-[#78849A]/15 text-[#142B50] border-[#78849A]/30",
      Icon: HelpCircle,
    },
    CONDITIONAL: {
      label: "Conditional",
      cls: "bg-[#E6A23C]/15 text-[#b57918] border-[#E6A23C]/30",
      Icon: AlertCircle,
    },
  };
  const { label, cls, Icon } = map[outcome];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function PostEligibilityExplorer({
  recruitment,
  profile,
  onUpdateProfile,
}: {
  recruitment: Recruitment;
  profile: UserProfile;
  onUpdateProfile?: (next: UserProfile) => void;
}) {
  const [filter, setFilter] = useState<
    "ALL" | "ELIGIBLE" | "INELIGIBLE" | "NEEDS_INFO_OR_CONDITIONAL"
  >("ALL");
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  const posts = useMemo(() => getPostsForRecruitment(recruitment), [recruitment]);
  const spec = useMemo(
    () => getRuleSpecForRecruitment(recruitment, posts),
    [recruitment, posts]
  );
  const report = useMemo(
    () => evaluateMultiLevelEligibility(profile, recruitment, posts, spec),
    [profile, recruitment, posts, spec]
  );

  const filteredPosts = report.postEvaluations.filter((p) => {
    if (filter === "ALL") return true;
    if (filter === "ELIGIBLE") return p.outcome === "ELIGIBLE";
    if (filter === "INELIGIBLE") return p.outcome === "INELIGIBLE";
    return p.outcome === "NEEDS_INFORMATION" || p.outcome === "CONDITIONAL";
  });

  return (
    <ClayCard className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#142B50]">
            Post Eligibility Explorer ({report.postEvaluations.length} Posts)
          </h3>
          <p className="text-xs text-[#78849A]">
            Evaluated independently across Examination → Recruitment → Post levels · Rule{" "}
            <span className="font-mono">{report.ruleVersion}</span> ({report.notificationRef})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#78849A] font-semibold">Exam Level:</span>
          <MultiLevelOutcomeBadge outcome={report.examOutcome} />
          <span className="text-[#78849A] font-semibold ml-1">Cycle Level:</span>
          <MultiLevelOutcomeBadge outcome={report.recruitmentOutcome} />
        </div>
      </div>

      {spec.metadata.corrigendumNote && (
        <div className="p-3 rounded-[14px] bg-[#F0ECFF]/65 border border-[#7357D9]/20 flex items-start gap-2 text-xs text-[#142B50]">
          <Info className="h-4 w-4 text-[#7357D9] shrink-0 mt-0.5" />
          <div>
            <strong>Version {spec.metadata.version}:</strong> {spec.metadata.corrigendumNote}{" "}
            {spec.previousVersions && spec.previousVersions.length > 0 && (
              <span className="text-[#78849A]">
                (Previous: {spec.previousVersions.map((v) => v.version).join(", ")})
              </span>
            )}
          </div>
        </div>
      )}

      {/* Contextual Attributes Prompt — Only shown if this recruitment's posts require them */}
      {onUpdateProfile && report.contextualFieldsNeeded.length > 0 && (
        <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2.5">
          <p className="text-xs font-bold text-[#142B50]">
            Additional Details Required by Specific Posts in {recruitment.title}
          </p>
          <div className="flex flex-wrap gap-3 text-xs">
            {report.contextualFieldsNeeded.includes("heightCm") && (
              <div>
                <label className="text-[#78849A] block mb-1">Height (cm)</label>
                <input
                  type="number"
                  min={120}
                  max={230}
                  placeholder="e.g. 170"
                  value={profile.heightCm ?? ""}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      heightCm: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-32 px-2.5 py-1.5 bg-white border border-[#E8EBF3] rounded-[10px]"
                />
              </div>
            )}
            {report.contextualFieldsNeeded.includes("experienceYears") && (
              <div>
                <label className="text-[#78849A] block mb-1">Experience (yrs)</label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  placeholder="e.g. 2"
                  value={profile.experienceYears ?? ""}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      experienceYears: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-32 px-2.5 py-1.5 bg-white border border-[#E8EBF3] rounded-[10px]"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["ALL", `All Posts (${report.postEvaluations.length})`],
            [
              "ELIGIBLE",
              `Eligible (${report.postEvaluations.filter((p) => p.outcome === "ELIGIBLE").length})`,
            ],
            [
              "INELIGIBLE",
              `Ineligible (${report.postEvaluations.filter((p) => p.outcome === "INELIGIBLE").length})`,
            ],
            [
              "NEEDS_INFO_OR_CONDITIONAL",
              `Needs Info / Conditional (${
                report.postEvaluations.filter(
                  (p) => p.outcome === "NEEDS_INFORMATION" || p.outcome === "CONDITIONAL"
                ).length
              })`,
            ],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              filter === key
                ? "clay-inset-violet text-[#7357D9]"
                : "bg-[#F3F5FA] text-[#78849A] hover:text-[#142B50]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Post Evaluation Cards */}
      <div className="space-y-3">
        {filteredPosts.map((postEval) => {
          const isOpen = expandedPostId === postEval.postId;
          return (
            <div
              key={postEval.postId}
              className="p-4 rounded-[18px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-[#142B50]">
                    {postEval.postName}
                  </h4>
                  <p className="text-xs text-[#78849A]">
                    Age: {postEval.ageCriteriaSummary} · Relaxation: {postEval.applicableRelaxation}
                  </p>
                  <p className="text-xs text-[#78849A]">
                    Education: {postEval.educationSummary}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <MultiLevelOutcomeBadge outcome={postEval.outcome} />
                  <button
                    type="button"
                    onClick={() => setExpandedPostId(isOpen ? null : postEval.postId)}
                    className="px-2.5 py-1.5 rounded-[10px] bg-white border border-[#E8EBF3] text-xs font-semibold text-[#142B50] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {isOpen ? "Hide Trace" : "Explain"}
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {postEval.missingFields.length > 0 && (
                <p className="text-xs text-[#142B50] bg-white px-3 py-2 rounded-[10px] border border-[#E8EBF3]">
                  <strong>Missing Information:</strong> {postEval.missingFields.join(", ")}
                </p>
              )}

              {postEval.additionalConditions.length > 0 && (
                <p className="text-xs text-[#78849A]">
                  <strong>Additional Conditions:</strong> {postEval.additionalConditions.join(" · ")}
                </p>
              )}

              {isOpen && (
                <div className="pt-2 border-t border-[#E8EBF3] overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[#78849A] border-b border-[#E8EBF3]">
                        <th className="pb-2 pr-2">Level</th>
                        <th className="pb-2 pr-2">Rule</th>
                        <th className="pb-2 pr-2">Your Value</th>
                        <th className="pb-2 pr-2">Required</th>
                        <th className="pb-2 text-right">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EBF3]">
                      {postEval.checks.map((chk, idx) => (
                        <tr key={`${chk.ruleName}-${idx}`}>
                          <td className="py-2 pr-2 font-mono text-[10px] text-[#7357D9]">
                            {chk.level}
                          </td>
                          <td className="py-2 pr-2">
                            <p className="font-bold text-[#142B50]">{chk.ruleName}</p>
                            <p className="text-[#78849A]">{chk.reason}</p>
                            <p className="text-[10px] text-[#78849A]">
                              {chk.notificationRef} · {chk.clause} · v{chk.ruleVersion}
                            </p>
                          </td>
                          <td className="py-2 pr-2 font-medium">{chk.candidateValue}</td>
                          <td className="py-2 pr-2 text-[#78849A]">{chk.requiredValue}</td>
                          <td className="py-2 text-right">
                            <MultiLevelOutcomeBadge outcome={chk.outcome} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ClayCard>
  );
}
