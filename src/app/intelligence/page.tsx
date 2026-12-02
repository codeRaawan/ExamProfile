"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { SocialCategory } from "@/types/examprofile";

export default function IntelligencePage() {
  const { recruitments, examinations } = useExamProfile();
  const activeCatalog = useMemo(
    () => recruitments.filter((r) => r.status !== "ARCHIVED"),
    [recruitments]
  );

  const [selectedRecId, setSelectedRecId] = useState(activeCatalog[0]?.id ?? "");
  const [compareRecId, setCompareRecId] = useState(activeCatalog[4]?.id ?? activeCatalog[1]?.id ?? "");
  const [selectedCategory, setSelectedCategory] = useState<SocialCategory | "ALL">("ALL");
  const [selectedYear, setSelectedYear] = useState<string>("ALL");

  const selectedRec = activeCatalog.find((r) => r.id === selectedRecId) ?? activeCatalog[0];
  const compareRec = activeCatalog.find((r) => r.id === compareRecId) ?? activeCatalog[1];

  const cutoffYears = useMemo(() => {
    if (!selectedRec) return [];
    return Array.from(new Set(selectedRec.cutoffs.map((c) => c.year))).sort();
  }, [selectedRec]);

  // Cutoff movement line chart data
  const cutoffMovementData = useMemo(() => {
    if (!selectedRec) return [];
    const years =
      selectedYear === "ALL" ? cutoffYears : cutoffYears.filter((y) => String(y) === selectedYear);

    return years.map((yr) => {
      const row = selectedRec.cutoffs.filter((c) => c.year === yr);
      return {
        year: String(yr),
        UR: row.find((c) => c.category === "UR")?.marks ?? 0,
        OBC: row.find((c) => c.category === "OBC")?.marks ?? 0,
        EWS: row.find((c) => c.category === "EWS")?.marks ?? 0,
        SC: row.find((c) => c.category === "SC")?.marks ?? 0,
        ST: row.find((c) => c.category === "ST")?.marks ?? 0,
      };
    });
  }, [selectedRec, cutoffYears, selectedYear]);

  // Category-wise vacancy distribution across top recruitments
  const categoryVacancyData = useMemo(() => {
    const byCat = new Map<string, { category: string; vacancies: number; cycles: number }>();
    activeCatalog.forEach((r) => {
      const key = r.category.replace("_", " ");
      const cur = byCat.get(key) ?? { category: key, vacancies: 0, cycles: 0 };
      cur.vacancies += r.totalVacancies;
      cur.cycles += 1;
      byCat.set(key, cur);
    });
    return Array.from(byCat.values()).sort((a, b) => b.vacancies - a.vacancies);
  }, [activeCatalog]);

  // Post-wise distribution for selected recruitment
  const postVacancyData = useMemo(() => {
    if (!selectedRec) return [];
    return selectedRec.vacancies.map((v) => ({
      post: v.postName.length > 20 ? `${v.postName.slice(0, 20)}…` : v.postName,
      total: v.total,
      ur: v.ur,
      obc: v.obc,
    }));
  }, [selectedRec]);

  // Year-wise illustrative trend
  const yearlyStatsData = useMemo(() => {
    const baseTotal = activeCatalog.reduce((s, r) => s + r.totalVacancies, 0);
    return [
      { year: "2024 (Demo)", vacancies: Math.round(baseTotal * 0.84), cycles: 18 },
      { year: "2025 (Demo)", vacancies: Math.round(baseTotal * 0.92), cycles: 20 },
      { year: "2026 (Demo)", vacancies: baseTotal, cycles: activeCatalog.length },
    ];
  }, [activeCatalog]);

  return (
    <AppShell
      title="Recruitment Intelligence"
      subtitle="Illustrative cutoff movement, vacancy trends, and side-by-side comparison"
    >
      {/* Filters */}
      <ClayCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] font-semibold text-[#78849A] block mb-1">
              Primary Recruitment
            </label>
            <select
              value={selectedRecId}
              onChange={(e) => setSelectedRecId(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {activeCatalog.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#78849A] block mb-1">
              Category Focus
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as SocialCategory | "ALL")}
              className="px-3 py-2 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              <option value="ALL">All Categories</option>
              <option value="UR">UR</option>
              <option value="OBC">OBC</option>
              <option value="EWS">EWS</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#78849A] block mb-1">Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              <option value="ALL">All Years</option>
              {cutoffYears.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
        <VerificationBadge status="ILLUSTRATIVE_DEMO" />
      </ClayCard>

      {/* Row 1: Cutoff Movement + Yearly Vacancy Trends */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            Cutoff Movement — {selectedRec?.title} (Demo)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cutoffMovementData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EBF3" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#78849A" }} />
                <YAxis tick={{ fontSize: 12, fill: "#78849A" }} />
                <Tooltip />
                <Legend />
                {(selectedCategory === "ALL" || selectedCategory === "UR") && (
                  <Line type="monotone" dataKey="UR" stroke="#142B50" strokeWidth={2.5} />
                )}
                {(selectedCategory === "ALL" || selectedCategory === "OBC") && (
                  <Line type="monotone" dataKey="OBC" stroke="#7357D9" strokeWidth={2.5} />
                )}
                {(selectedCategory === "ALL" || selectedCategory === "EWS") && (
                  <Line type="monotone" dataKey="EWS" stroke="#239B76" strokeWidth={2} />
                )}
                {(selectedCategory === "ALL" || selectedCategory === "SC") && (
                  <Line type="monotone" dataKey="SC" stroke="#E6A23C" strokeWidth={2} />
                )}
                {(selectedCategory === "ALL" || selectedCategory === "ST") && (
                  <Line type="monotone" dataKey="ST" stroke="#DB5262" strokeWidth={2} />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ClayCard>

        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            Year-Wise Recruitment Volume (Demo)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyStatsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EBF3" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#78849A" }} />
                <YAxis tick={{ fontSize: 12, fill: "#78849A" }} />
                <Tooltip />
                <Bar dataKey="vacancies" name="Total Demo Vacancies" fill="#7357D9" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ClayCard>
      </div>

      {/* Row 2: Agency Vacancies + Post-Wise Distribution */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            Vacancies by Recruitment Sector (Demo)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryVacancyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EBF3" />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: "#78849A" }} />
                <YAxis tick={{ fontSize: 11, fill: "#78849A" }} />
                <Tooltip />
                <Bar dataKey="vacancies" fill="#142B50" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ClayCard>

        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            Post-Wise Distribution — {selectedRec?.title}
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={postVacancyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EBF3" />
                <XAxis dataKey="post" tick={{ fontSize: 10, fill: "#78849A" }} />
                <YAxis tick={{ fontSize: 11, fill: "#78849A" }} />
                <Tooltip />
                <Bar dataKey="total" name="Total Posts" fill="#239B76" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ClayCard>
      </div>

      {/* Recruitment Side-by-Side Comparison */}
      {selectedRec && compareRec && (
        <ClayCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#142B50]">Recruitment Comparison</h2>
            <select
              aria-label="Compare against recruitment"
              value={compareRecId}
              onChange={(e) => setCompareRecId(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {activeCatalog.map((r) => (
                <option key={r.id} value={r.id}>
                  Compare: {r.title}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                  <th className="pb-3">Metric</th>
                  <th className="pb-3">{selectedRec.title}</th>
                  <th className="pb-3">{compareRec.title}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EBF3]">
                <tr>
                  <td className="py-2.5 text-[#78849A]">Examination</td>
                  <td className="py-2.5 font-semibold">
                    {examinations.find((e) => e.id === selectedRec.examinationId)?.shortName}
                  </td>
                  <td className="py-2.5 font-semibold">
                    {examinations.find((e) => e.id === compareRec.examinationId)?.shortName}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#78849A]">Vacancies (Demo)</td>
                  <td className="py-2.5 font-bold text-[#142B50]">
                    {selectedRec.totalVacancies.toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5 font-bold text-[#142B50]">
                    {compareRec.totalVacancies.toLocaleString("en-IN")}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#78849A]">Est. In-Hand Salary</td>
                  <td className="py-2.5 font-semibold text-[#239B76]">
                    ₹{selectedRec.estimatedInHand.toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5 font-semibold text-[#239B76]">
                    ₹{compareRec.estimatedInHand.toLocaleString("en-IN")}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#78849A]">Age Limit (UR)</td>
                  <td className="py-2.5">
                    {selectedRec.eligibilityRules[0]?.minAge}–{selectedRec.eligibilityRules[0]?.maxAge} yrs
                  </td>
                  <td className="py-2.5">
                    {compareRec.eligibilityRules[0]?.minAge}–{compareRec.eligibilityRules[0]?.maxAge} yrs
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#78849A]">Application Fee (Gen)</td>
                  <td className="py-2.5">₹{selectedRec.applicationFeeGen}</td>
                  <td className="py-2.5">₹{compareRec.applicationFeeGen}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </ClayCard>
      )}
    </AppShell>
  );
}
