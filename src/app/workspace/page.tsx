"use client";

import React, { useState } from "react";
import { Download, IndianRupee, MapPin, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { readFromStorage, writeToStorage } from "@/lib/storage";

interface ExamCentreRecord {
  id: string;
  recruitmentId: string;
  centreName: string;
  city: string;
  address: string;
  reportingTime: string;
  travelNotes: string;
}

const EXAM_CENTRES_KEY = "examprofile_exam_centres_v1";

export default function PersonalWorkspacePage() {
  const { recruitments, applications, profile, watchlist, reminders } = useExamProfile();

  const [centres, setCentres] = useState<ExamCentreRecord[]>(() =>
    readFromStorage<ExamCentreRecord[]>(EXAM_CENTRES_KEY, [
      {
        id: "ctr-1",
        recruitmentId: "rec-rrb-ntpc-2026",
        centreName: "iON Digital Zone Patliputra",
        city: "Patna",
        address: "Patliputra Industrial Area, Patna, Bihar",
        reportingTime: "08:30 AM",
        travelNotes: "Reach 45 mins early; Metro/Auto from Patna Jn.",
      },
    ])
  );

  const [recId, setRecId] = useState(recruitments[0]?.id ?? "");
  const [centreName, setCentreName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [reportingTime, setReportingTime] = useState("08:30 AM");
  const [travelNotes, setTravelNotes] = useState("");

  const handleAddCentre = (e: React.FormEvent) => {
    e.preventDefault();
    if (!centreName.trim() || !city.trim()) return;
    const next = [
      {
        id: `ctr-${Date.now()}`,
        recruitmentId: recId,
        centreName: centreName.trim(),
        city: city.trim(),
        address: address.trim(),
        reportingTime,
        travelNotes: travelNotes.trim(),
      },
      ...centres,
    ];
    setCentres(next);
    writeToStorage(EXAM_CENTRES_KEY, next);
    setCentreName("");
    setCity("");
    setAddress("");
    setTravelNotes("");
  };

  const deleteCentre = (id: string) => {
    const next = centres.filter((c) => c.id !== id);
    setCentres(next);
    writeToStorage(EXAM_CENTRES_KEY, next);
  };

  const handleExportPersonalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      applications,
      watchlist,
      reminders,
      examCentres: centres,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "examprofile-personal-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalFees = applications.reduce((s, a) => s + (a.feePaid || 0), 0);

  return (
    <AppShell
      title="Personal Workspace"
      subtitle="Fee tracker, examination centre manager, and personal data export"
    >
      {/* Fee Tracker Summary */}
      <div className="grid sm:grid-cols-3 gap-4">
        <ClayCard className="p-4 flex items-center gap-3">
          <div className="h-10 w-10 clay-icon-tile bg-[#239B76]/12 text-[#239B76] flex items-center justify-center">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs text-[#78849A] block">Total Yearly Fee Spend</span>
            <span className="text-xl font-bold text-[#142B50]">
              ₹{totalFees.toLocaleString("en-IN")}
            </span>
          </div>
        </ClayCard>

        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Saved Exam Centres</span>
          <span className="text-xl font-bold text-[#7357D9]">{centres.length}</span>
        </ClayCard>

        <ClayCard className="p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#78849A] block">Personal Data Portability</span>
            <span className="text-xs font-semibold text-[#142B50]">JSON Export</span>
          </div>
          <ClayButton variant="secondary" size="sm" onClick={handleExportPersonalData}>
            <Download className="h-3.5 w-3.5" /> Export
          </ClayButton>
        </ClayCard>
      </div>

      {/* Fee Ledger */}
      <ClayCard className="overflow-x-auto space-y-3">
        <h2 className="text-base font-bold text-[#142B50]">Application Fee Ledger</h2>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
              <th className="pb-2">Recruitment</th>
              <th className="pb-2">Date</th>
              <th className="pb-2">Status</th>
              <th className="pb-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {applications.map((app) => {
              const rec = recruitments.find((r) => r.id === app.recruitmentId);
              return (
                <tr key={app.id}>
                  <td className="py-2.5 font-semibold text-[#142B50]">
                    {rec?.title ?? app.recruitmentId}
                  </td>
                  <td className="py-2.5 text-[#78849A]">{app.applicationDate || "—"}</td>
                  <td className="py-2.5 text-[#7357D9] font-semibold">
                    {app.feePaid > 0 ? "PAID" : "NOT PAID / EXEMPT"}
                  </td>
                  <td className="py-2.5 text-right font-bold">₹{app.feePaid}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ClayCard>

      {/* Exam Centre Manager */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <ClayCard className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Save Exam Centre</h2>
          </div>
          <form onSubmit={handleAddCentre} className="space-y-2.5 text-sm">
            <select
              value={recId}
              onChange={(e) => setRecId(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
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
              placeholder="Centre Name"
              value={centreName}
              onChange={(e) => setCentreName(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
              <input
                type="text"
                placeholder="Reporting Time"
                value={reportingTime}
                onChange={(e) => setReportingTime(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
            <input
              type="text"
              placeholder="Full Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <input
              type="text"
              placeholder="Travel Notes / Instructions"
              value={travelNotes}
              onChange={(e) => setTravelNotes(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <ClayButton type="submit" variant="primary" size="sm" className="w-full">
              <Plus className="h-4 w-4" /> Save Centre
            </ClayButton>
          </form>
        </ClayCard>

        <div className="lg:col-span-8 grid sm:grid-cols-2 gap-4">
          {centres.map((c) => {
            const rec = recruitments.find((r) => r.id === c.recruitmentId);
            return (
              <ClayCard key={c.id} className="space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[#142B50]">{c.centreName}</p>
                    <p className="text-[#7357D9] font-semibold">
                      {c.city} · Reporting {c.reportingTime}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCentre(c.id)}
                    className="text-[#DB5262] p-1 cursor-pointer"
                    aria-label="Delete centre"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-[#78849A]">{rec?.title}</p>
                {c.address && <p className="text-[#17243A]">{c.address}</p>}
                {c.travelNotes && (
                  <p className="p-2 rounded-[10px] bg-[#F8F9FD] text-[#78849A]">{c.travelNotes}</p>
                )}
              </ClayCard>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
