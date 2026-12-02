"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, CheckCircle2, ExternalLink, FileSpreadsheet, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { PREVIOUS_YEAR_PAPERS, SYLLABI } from "@/data/examinationIntelligence";
import { readFromStorage, writeToStorage } from "@/lib/storage";

const SYLLABUS_PROGRESS_KEY = "examprofile_syllabus_progress_v1";

export default function SyllabusAndPapersPage() {
  const { examinations } = useExamProfile();
  const [selectedExamId, setSelectedExamId] = useState("exam-ssc-cgl");
  const [search, setSearch] = useState("");
  const [pyqYearFilter, setPyqYearFilter] = useState<string>("ALL");
  const [completedTopicIds, setCompletedTopicIds] = useState<string[]>(() =>
    readFromStorage<string[]>(SYLLABUS_PROGRESS_KEY, [])
  );

  const toggleTopic = (topicId: string) => {
    setCompletedTopicIds((prev) => {
      const next = prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId];
      writeToStorage(SYLLABUS_PROGRESS_KEY, next);
      return next;
    });
  };

  const activeSyllabus = useMemo(
    () => SYLLABI.find((s) => s.examinationId === selectedExamId) ?? SYLLABI[0],
    [selectedExamId]
  );

  const totalTopics = activeSyllabus.subjects.reduce((s, sub) => s + sub.topics.length, 0);
  const doneTopics = activeSyllabus.subjects.reduce(
    (s, sub) => s + sub.topics.filter((t) => completedTopicIds.includes(t.id)).length,
    0
  );
  const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;

  const filteredPapers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PREVIOUS_YEAR_PAPERS.filter((p) => {
      if (selectedExamId !== "ALL" && p.examinationId !== selectedExamId) return false;
      if (pyqYearFilter !== "ALL" && String(p.year) !== pyqYearFilter) return false;
      if (q && !`${p.stage} ${p.shift} ${p.topicTags.join(" ")}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [selectedExamId, pyqYearFilter, search]);

  return (
    <AppShell
      title="Syllabus & Previous-Year Papers"
      subtitle="Hierarchical syllabus progress tracking and verified PYQ archive (Zero AI)"
    >
      <ClayCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select examination"
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="px-3.5 py-2.5 text-sm font-semibold bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
          >
            {examinations.slice(0, 8).map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.shortName} — {ex.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="h-4 w-4 text-[#78849A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter topics or paper tags..."
              className="pl-9 pr-3 py-2 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
            />
          </div>
        </div>

        <div className="text-xs font-semibold text-[#7357D9] bg-[#F0ECFF] px-3.5 py-2 rounded-full">
          Syllabus Progress: {doneTopics}/{totalTopics} ({pct}%)
        </div>
      </ClayCard>

      {/* Hierarchical Syllabus Explorer */}
      <ClayCard className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#7357D9]" />
            <div>
              <h2 className="text-base font-bold text-[#142B50]">{activeSyllabus.title}</h2>
              <p className="text-xs text-[#78849A]">
                Version {activeSyllabus.version} · {activeSyllabus.changeNote}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {activeSyllabus.subjects.map((sub) => (
            <div key={sub.id} className="space-y-2">
              <h3 className="text-sm font-bold text-[#142B50] uppercase tracking-wider">
                {sub.name}
              </h3>
              <div className="grid md:grid-cols-2 gap-3">
                {sub.topics
                  .filter(
                    (t) =>
                      !search.trim() ||
                      `${t.unit} ${t.topic} ${t.subtopics.join(" ")}`
                        .toLowerCase()
                        .includes(search.trim().toLowerCase())
                  )
                  .map((t) => {
                    const checked = completedTopicIds.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className={`p-3.5 rounded-[16px] border cursor-pointer flex items-start gap-3 transition ${
                          checked
                            ? "clay-inset-violet border-[#7357D9]/30"
                            : "bg-[#F8F9FD] border-[#E8EBF3]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopic(t.id)}
                          className="mt-1 accent-[#7357D9]"
                        />
                        <div className="space-y-1 text-xs">
                          <span className="text-[11px] font-semibold text-[#7357D9] block">
                            {t.unit}
                          </span>
                          <p className="font-bold text-[#142B50]">{t.topic}</p>
                          <p className="text-[#78849A]">{t.subtopics.join(" · ")}</p>
                        </div>
                      </label>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </ClayCard>

      {/* Previous-Year Paper Archive */}
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#239B76]" />
            <h2 className="text-base font-bold text-[#142B50]">
              Previous-Year Paper Archive ({filteredPapers.length})
            </h2>
          </div>

          <select
            aria-label="Filter papers by year"
            value={pyqYearFilter}
            onChange={(e) => setPyqYearFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px]"
          >
            <option value="ALL">All Years</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
        </div>

        {filteredPapers.length === 0 ? (
          <p className="text-xs text-[#78849A] py-6 text-center">
            No archived papers match the current filter.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {filteredPapers.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#142B50] text-sm">
                    {p.year} · {p.stage} ({p.shift})
                  </span>
                  <VerificationBadge status={p.verificationStatus} />
                </div>
                <p className="text-[#78849A]">
                  Language: {p.language} · Difficulty: {p.difficulty}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {p.topicTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full bg-white border border-[#E8EBF3] text-[11px]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <a
                    href={p.paperUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#7357D9] inline-flex items-center gap-1 hover:underline"
                  >
                    Question Paper <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={p.answerKeyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#239B76] inline-flex items-center gap-1 hover:underline"
                  >
                    <CheckCircle2 className="h-3 w-3" /> Official Answer Key
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </AppShell>
  );
}
