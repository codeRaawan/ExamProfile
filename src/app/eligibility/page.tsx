"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckSquare, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PostEligibilityExplorer } from "@/components/eligibility/PostEligibilityExplorer";
import {
  ClayButton,
  ClayCard,
  EligibilityBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { EDUCATION_LABELS, evaluateEligibility } from "@/lib/eligibilityEngine";
import { EducationLevel, SocialCategory, UserProfile } from "@/types/examprofile";

const STATES = [
  "Bihar",
  "Uttar Pradesh",
  "Delhi",
  "Maharashtra",
  "Rajasthan",
  "Madhya Pradesh",
  "West Bengal",
  "Tamil Nadu",
  "Karnataka",
  "Other",
];

export default function EligibilityPage() {
  const { profile, updateProfile, recruitments } = useExamProfile();
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    recruitments.filter((r) => r.status === "ACTIVE").slice(0, 4).map((r) => r.id)
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const activeCatalog = useMemo(
    () => recruitments.filter((r) => r.status !== "ARCHIVED"),
    [recruitments]
  );

  const toggleRecruitment = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const results = useMemo(() => {
    return activeCatalog
      .filter((r) => selectedIds.includes(r.id))
      .map((rec) => ({
        rec,
        evaluation: evaluateEligibility(draft, rec),
      }));
  }, [activeCatalog, selectedIds, draft]);

  const handleSaveToProfile = () => {
    updateProfile(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <AppShell
      title="Eligibility Calculator"
      subtitle="Deterministic, rule-versioned evaluation using your profile inputs"
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Candidate Inputs */}
        <ClayCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#142B50]">Your Eligibility Inputs</h2>
            <button
              type="button"
              onClick={() => setDraft(profile)}
              className="text-xs font-semibold text-[#7357D9] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Sync Profile
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                value={draft.dateOfBirth}
                onChange={(e) => setDraft({ ...draft, dateOfBirth: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Category</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as SocialCategory })
                }
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                <option value="UR">General (UR)</option>
                <option value="OBC">OBC (NCL)</option>
                <option value="EWS">EWS</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Gender (where required)
              </label>
              <select
                value={draft.gender}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    gender: e.target.value as UserProfile["gender"],
                  })
                }
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Domicile State
              </label>
              <select
                value={draft.domicileState}
                onChange={(e) => setDraft({ ...draft, domicileState: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                <option value="">Select State</option>
                {STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Educational Qualification
              </label>
              <select
                value={draft.highestQualification}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    highestQualification: e.target.value as EducationLevel,
                  })
                }
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                {Object.entries(EDUCATION_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Qualification Completion Date
              </label>
              <input
                type="date"
                value={draft.qualificationCompletionDate}
                onChange={(e) =>
                  setDraft({ ...draft, qualificationCompletionDate: e.target.value })
                }
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Nationality</label>
              <input
                type="text"
                value={draft.nationality}
                onChange={(e) => setDraft({ ...draft, nationality: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#142B50] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isPwbd}
                  onChange={(e) => setDraft({ ...draft, isPwbd: e.target.checked })}
                  className="h-4 w-4 accent-[#7357D9]"
                />
                PwBD Relaxation
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#78849A] block mb-1">
              Additional Qualifications (comma-separated)
            </label>
            <input
              type="text"
              value={draft.additionalQualifications.join(", ")}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  additionalQualifications: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="e.g., CTET, CCC, GATE 2026"
              className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
            />
          </div>

          <ClayButton variant="primary" size="sm" onClick={handleSaveToProfile} className="w-full">
            {savedNotice ? "Saved to Your Profile ✓" : "Save Inputs to Profile"}
          </ClayButton>

          {/* Recruitment Multi-Select */}
          <div className="pt-3 border-t border-[#E8EBF3] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#78849A]">
                Select Recruitments ({selectedIds.length})
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds(activeCatalog.map((r) => r.id))}
                className="text-xs font-semibold text-[#7357D9] hover:underline cursor-pointer"
              >
                Select All
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {activeCatalog.map((rec) => {
                const checked = selectedIds.includes(rec.id);
                return (
                  <label
                    key={rec.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-[12px] text-xs cursor-pointer border transition ${
                      checked
                        ? "clay-inset-violet text-[#142B50] font-semibold"
                        : "bg-[#F8F9FD] border-[#E8EBF3] text-[#78849A]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRecruitment(rec.id)}
                      className="accent-[#7357D9]"
                    />
                    <span className="truncate">{rec.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </ClayCard>

        {/* Right: Evaluation Results */}
        <div className="lg:col-span-7 space-y-4">
          {results.length === 0 ? (
            <ClayCard className="text-center py-12 space-y-2">
              <CheckSquare className="h-8 w-8 text-[#7357D9] mx-auto" />
              <p className="text-base font-bold text-[#142B50]">Select at least one recruitment</p>
              <p className="text-sm text-[#78849A]">
                Choose recruitments on the left to run deterministic rule evaluations.
              </p>
            </ClayCard>
          ) : (
            results.map(({ rec, evaluation }) => (
              <ClayCard key={rec.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <VerificationBadge status="ILLUSTRATIVE_DEMO" />
                      <span className="text-xs font-mono text-[#78849A]">
                        Rule v{evaluation.ruleVersion}
                      </span>
                    </div>
                    <Link
                      href={`/jobs/${rec.slug}`}
                      className="text-lg font-bold text-[#142B50] hover:text-[#7357D9] transition"
                    >
                      {rec.title}
                    </Link>
                  </div>
                  <EligibilityBadge status={evaluation.overallStatus} />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E8EBF3] text-[#78849A]">
                        <th className="pb-2 pr-3">Rule Evaluated</th>
                        <th className="pb-2 px-2">Your Value</th>
                        <th className="pb-2 px-2">Required</th>
                        <th className="pb-2 pl-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EBF3]">
                      {evaluation.items.map((item) => (
                        <tr key={item.ruleName}>
                          <td className="py-2.5 pr-3">
                            <p className="font-bold text-[#142B50]">{item.ruleName}</p>
                            <p className="text-[#78849A]">{item.reason}</p>
                            <p className="text-[10px] text-[#78849A] mt-0.5">
                              Ref: {item.sourceReference}
                            </p>
                          </td>
                          <td className="py-2.5 px-2 font-medium text-[#17243A]">
                            {item.userValue}
                          </td>
                          <td className="py-2.5 px-2 text-[#78849A]">{item.requiredCondition}</td>
                          <td className="py-2.5 pl-2 text-right">
                            <EligibilityBadge status={item.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <PostEligibilityExplorer
                  recruitment={rec}
                  profile={draft}
                  onUpdateProfile={setDraft}
                />
              </ClayCard>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
