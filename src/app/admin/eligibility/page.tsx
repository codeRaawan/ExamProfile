"use client";

import React, { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { EDUCATION_LABELS } from "@/lib/eligibilityEngine";
import { EducationLevel } from "@/types/examprofile";

export default function AdminEligibilityPage() {
  const { recruitments, upsertRecruitment } = useExamProfile();
  const [selectedId, setSelectedId] = useState(recruitments[0]?.id ?? "");
  const selectedRec = recruitments.find((r) => r.id === selectedId) ?? recruitments[0];
  const rule = selectedRec?.eligibilityRules[0];

  const [minAge, setMinAge] = useState(rule?.minAge ?? 18);
  const [maxAge, setMaxAge] = useState(rule?.maxAge ?? 30);
  const [requiredEducation, setRequiredEducation] = useState<EducationLevel>(
    rule?.requiredEducation ?? "GRADUATE"
  );
  const [ageReferenceDate, setAgeReferenceDate] = useState(
    rule?.ageReferenceDate ?? "2026-08-01"
  );
  const [saved, setSaved] = useState(false);

  const handleSelectChange = (id: string) => {
    setSelectedId(id);
    const next = recruitments.find((r) => r.id === id);
    const nextRule = next?.eligibilityRules[0];
    if (nextRule) {
      setMinAge(nextRule.minAge);
      setMaxAge(nextRule.maxAge);
      setRequiredEducation(nextRule.requiredEducation);
      setAgeReferenceDate(nextRule.ageReferenceDate);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRec || !rule) return;
    upsertRecruitment({
      ...selectedRec,
      eligibilityRules: [
        {
          ...rule,
          minAge,
          maxAge,
          requiredEducation,
          ageReferenceDate,
        },
        ...selectedRec.eligibilityRules.slice(1),
      ],
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AdminShell title="Admin · Eligibility Rules">
      <ClayCard className="max-w-2xl space-y-4">
        <h2 className="text-base font-bold text-[#142B50]">Configure Deterministic Rule</h2>
        <form onSubmit={handleSave} className="space-y-3 text-sm">
          <div>
            <label className="text-xs font-semibold text-[#78849A] block mb-1">
              Select Recruitment
            </label>
            <select
              value={selectedId}
              onChange={(e) => handleSelectChange(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {recruitments.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Min Age</label>
              <input
                type="number"
                value={minAge}
                onChange={(e) => setMinAge(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Max Age (UR)</label>
              <input
                type="number"
                value={maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Required Education
              </label>
              <select
                value={requiredEducation}
                onChange={(e) => setRequiredEducation(e.target.value as EducationLevel)}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                {Object.entries(EDUCATION_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Age Reference Date
              </label>
              <input
                type="date"
                value={ageReferenceDate}
                onChange={(e) => setAgeReferenceDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
          </div>

          <ClayButton type="submit" variant="primary" size="sm">
            Save Rule Configuration
          </ClayButton>
          {saved && (
            <p className="text-xs font-semibold text-[#239B76]">
              Eligibility rule updated in prototype catalog.
            </p>
          )}
        </form>
      </ClayCard>
    </AdminShell>
  );
}
