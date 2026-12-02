"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

export default function AdminVacanciesPage() {
  const { recruitments, upsertRecruitment } = useExamProfile();
  const [selectedId, setSelectedId] = useState(recruitments[0]?.id ?? "");
  const [postName, setPostName] = useState("");
  const [ur, setUr] = useState(100);
  const [obc, setObc] = useState(60);
  const [ews, setEws] = useState(25);
  const [sc, setSc] = useState(35);
  const [st, setSt] = useState(20);
  const [pwbd, setPwbd] = useState(10);

  const selectedRec = recruitments.find((r) => r.id === selectedId) ?? recruitments[0];

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRec || !postName.trim()) return;
    const total = ur + obc + ews + sc + st;
    const nextVacancies = [
      ...selectedRec.vacancies,
      {
        id: `vac-${Date.now()}`,
        postName: postName.trim(),
        department: selectedRec.department,
        payLevel: selectedRec.payLevel,
        ur,
        obc,
        ews,
        sc,
        st,
        pwbd,
        total,
      },
    ];
    const nextTotal = nextVacancies.reduce((s, v) => s + v.total, 0);
    upsertRecruitment({
      ...selectedRec,
      vacancies: nextVacancies,
      totalVacancies: nextTotal,
    });
    setPostName("");
  };

  return (
    <AdminShell title="Admin · Vacancies">
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <ClayCard className="lg:col-span-4 space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">Add Post Vacancy Row</h2>
          <form onSubmit={handleAddPost} className="space-y-3 text-sm">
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
            <input
              type="text"
              required
              placeholder="Post Name"
              value={postName}
              onChange={(e) => setPostName(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <div className="grid grid-cols-3 gap-2">
              {[
                ["UR", ur, setUr],
                ["OBC", obc, setObc],
                ["EWS", ews, setEws],
                ["SC", sc, setSc],
                ["ST", st, setSt],
                ["PwBD", pwbd, setPwbd],
              ].map(([label, val, setter]) => (
                <div key={String(label)}>
                  <label className="text-[11px] text-[#78849A]">{String(label)}</label>
                  <input
                    type="number"
                    min={0}
                    value={Number(val)}
                    onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px]"
                  />
                </div>
              ))}
            </div>
            <ClayButton type="submit" variant="primary" size="sm" className="w-full">
              <Plus className="h-4 w-4" /> Add Vacancy Breakdown
            </ClayButton>
          </form>
        </ClayCard>

        <ClayCard className="lg:col-span-8 overflow-x-auto space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            {selectedRec?.title} — Post Matrix ({selectedRec?.totalVacancies.toLocaleString("en-IN")}{" "}
            total)
          </h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-2">Post</th>
                <th className="pb-2 text-right">UR</th>
                <th className="pb-2 text-right">OBC</th>
                <th className="pb-2 text-right">EWS</th>
                <th className="pb-2 text-right">SC</th>
                <th className="pb-2 text-right">ST</th>
                <th className="pb-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {selectedRec?.vacancies.map((v) => (
                <tr key={v.id}>
                  <td className="py-2.5 font-semibold text-[#142B50]">{v.postName}</td>
                  <td className="py-2.5 text-right">{v.ur}</td>
                  <td className="py-2.5 text-right">{v.obc}</td>
                  <td className="py-2.5 text-right">{v.ews}</td>
                  <td className="py-2.5 text-right">{v.sc}</td>
                  <td className="py-2.5 text-right">{v.st}</td>
                  <td className="py-2.5 text-right font-bold text-[#7357D9]">{v.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ClayCard>
      </div>
    </AdminShell>
  );
}
