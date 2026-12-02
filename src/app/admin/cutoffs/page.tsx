"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { SocialCategory } from "@/types/examprofile";

export default function AdminCutoffsPage() {
  const { recruitments, upsertRecruitment } = useExamProfile();
  const [selectedId, setSelectedId] = useState(recruitments[0]?.id ?? "");
  const [year, setYear] = useState(2025);
  const [stage, setStage] = useState("Tier-I");
  const [category, setCategory] = useState<SocialCategory>("UR");
  const [marks, setMarks] = useState(145);
  const [maxMarks, setMaxMarks] = useState(200);

  const selectedRec = recruitments.find((r) => r.id === selectedId) ?? recruitments[0];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRec) return;
    upsertRecruitment({
      ...selectedRec,
      cutoffs: [
        {
          id: `cut-${Date.now()}`,
          year,
          stage,
          category,
          marks,
          maxMarks,
          isDemoData: true,
        },
        ...selectedRec.cutoffs,
      ],
    });
  };

  return (
    <AdminShell title="Admin · Historical Cutoffs">
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <ClayCard className="lg:col-span-4 space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">Add Cutoff Entry</h2>
          <form onSubmit={handleAdd} className="space-y-3 text-sm">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {recruitments.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
              <input
                type="text"
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                placeholder="Stage"
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SocialCategory)}
                className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="UR">UR</option>
                <option value="OBC">OBC</option>
                <option value="EWS">EWS</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
              <input
                type="number"
                step="0.25"
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
                className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
              <input
                type="number"
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
                className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
            <ClayButton type="submit" variant="primary" size="sm" className="w-full">
              <Plus className="h-4 w-4" /> Add Cutoff Record
            </ClayButton>
          </form>
        </ClayCard>

        <ClayCard className="lg:col-span-8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-2">Year</th>
                <th className="pb-2">Stage</th>
                <th className="pb-2">Category</th>
                <th className="pb-2 text-right">Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {selectedRec?.cutoffs.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 font-bold">{c.year}</td>
                  <td className="py-2.5 text-[#78849A]">{c.stage}</td>
                  <td className="py-2.5 font-semibold text-[#7357D9]">{c.category}</td>
                  <td className="py-2.5 text-right font-semibold">
                    {c.marks} / {c.maxMarks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ClayCard>
      </div>
    </AdminShell>
  );
}
