"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { detectExamClashes } from "@/lib/clashDetector";
import { RecruitmentDate } from "@/types/examprofile";

interface CalendarEventItem {
  id: string;
  date: string;
  label: string;
  eventType: RecruitmentDate["eventType"];
  recruitmentId: string;
  recruitmentTitle: string;
  recruitmentSlug: string;
  isTentative: boolean;
}

const EVENT_COLORS: Record<RecruitmentDate["eventType"], { label: string; cls: string }> = {
  APPLICATION_END: { label: "Deadline", cls: "bg-[#DB5262]/15 text-[#DB5262]" },
  EXAM: { label: "Examination", cls: "bg-[#7357D9]/15 text-[#7357D9]" },
  ADMIT_CARD: { label: "Admit Card", cls: "bg-[#E6A23C]/18 text-[#b57918]" },
  RESULT: { label: "Result", cls: "bg-[#239B76]/15 text-[#239B76]" },
  NOTIFICATION: { label: "Notification", cls: "bg-[#142B50]/12 text-[#142B50]" },
  APPLICATION_START: { label: "App Opens", cls: "bg-[#239B76]/12 text-[#239B76]" },
  FEE_DEADLINE: { label: "Fee Due", cls: "bg-[#DB5262]/12 text-[#DB5262]" },
  CORRECTION: { label: "Correction", cls: "bg-[#E6A23C]/12 text-[#b57918]" },
};

export default function CalendarPage() {
  const { recruitments, applications } = useExamProfile();
  const clashes = useMemo(
    () => detectExamClashes(applications, recruitments),
    [applications, recruitments]
  );
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [yearMonth, setYearMonth] = useState({ year: 2026, month: 11 }); // 0-indexed: 11 = Dec 2026
  const [selectedRecId, setSelectedRecId] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<RecruitmentDate["eventType"] | "ALL">("ALL");
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(null);

  const allEvents = useMemo<CalendarEventItem[]>(() => {
    return recruitments
      .filter((r) => r.status !== "ARCHIVED")
      .flatMap((r) =>
        r.dates.map((d) => ({
          id: d.id,
          date: d.date,
          label: d.label,
          eventType: d.eventType,
          recruitmentId: r.id,
          recruitmentTitle: r.title,
          recruitmentSlug: r.slug,
          isTentative: d.isTentative,
        }))
      )
      .filter((ev) => {
        if (selectedRecId !== "ALL" && ev.recruitmentId !== selectedRecId) return false;
        if (selectedType !== "ALL" && ev.eventType !== selectedType) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [recruitments, selectedRecId, selectedType]);

  const monthLabel = new Date(yearMonth.year, yearMonth.month, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = new Date(yearMonth.year, yearMonth.month + 1, 0).getDate();
  const firstDayOffset = new Date(yearMonth.year, yearMonth.month, 1).getDay();

  const shiftMonth = (delta: number) => {
    const d = new Date(yearMonth.year, yearMonth.month + delta, 1);
    setYearMonth({ year: d.getFullYear(), month: d.getMonth() });
  };

  const monthPrefix = `${yearMonth.year}-${String(yearMonth.month + 1).padStart(2, "0")}`;
  const monthEvents = allEvents.filter((e) => e.date.startsWith(monthPrefix));

  return (
    <AppShell
      title="Recruitment Calendar"
      subtitle="Track application deadlines, admit cards, exams, and exact exam-date clashes"
    >
      {clashes.length > 0 && (
        <div className="p-4 rounded-[18px] bg-[#DB5262]/12 border border-[#DB5262]/30 flex items-start gap-3 text-xs sm:text-sm text-[#142B50]">
          <AlertTriangle className="h-5 w-5 text-[#DB5262] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#DB5262]">
              Exam Clash Detector: {clashes.length} Exact Date Conflict(s) Found
            </p>
            {clashes.map((c) => (
              <p key={c.id}>{c.message}</p>
            ))}
          </div>
        </div>
      )}
      {/* Controls */}
      <ClayCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="h-9 w-9 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-base font-bold text-[#142B50] min-w-[140px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="h-9 w-9 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by recruitment"
            value={selectedRecId}
            onChange={(e) => setSelectedRecId(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          >
            <option value="ALL">All Recruitments</option>
            {recruitments.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by event type"
            value={selectedType}
            onChange={(e) =>
              setSelectedType(e.target.value as RecruitmentDate["eventType"] | "ALL")
            }
            className="px-3 py-2 text-xs sm:text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          >
            <option value="ALL">All Event Types</option>
            {Object.entries(EVENT_COLORS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <div className="flex bg-[#F3F5FA] p-1 rounded-[12px] border border-[#E8EBF3]">
            {(["month", "week"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1 rounded-[10px] text-xs font-semibold capitalize cursor-pointer ${
                  viewMode === m ? "clay-inset-violet text-[#7357D9]" : "text-[#78849A]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </ClayCard>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Calendar Grid or Week List */}
        <ClayCard className="lg:col-span-8">
          {viewMode === "month" ? (
            <>
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#78849A] pb-2">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstDayOffset }).map((_, i) => (
                  <div key={`empty-${i}`} className="min-h-[76px] rounded-[12px] bg-[#F8F9FD]/50" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const iso = `${monthPrefix}-${String(day).padStart(2, "0")}`;
                  const dayEvents = monthEvents.filter((e) => e.date === iso);
                  return (
                    <div
                      key={iso}
                      className="min-h-[76px] p-1.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex flex-col gap-1"
                    >
                      <span className="text-xs font-bold text-[#142B50]">{day}</span>
                      <div className="space-y-1 overflow-hidden">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={`w-full text-left px-1.5 py-0.5 rounded-[6px] text-[10px] font-semibold truncate cursor-pointer ${
                              EVENT_COLORS[ev.eventType].cls
                            }`}
                          >
                            {ev.recruitmentTitle.split(" ")[0]} · {EVENT_COLORS[ev.eventType].label}
                          </button>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="text-[10px] text-[#78849A] block pl-1">
                            +{dayEvents.length - 2} more
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              <h2 className="text-base font-bold text-[#142B50]">
                Chronological Agenda ({monthLabel})
              </h2>
              {monthEvents.length === 0 ? (
                <p className="text-sm text-[#78849A] py-8 text-center">
                  No events scheduled for {monthLabel} with current filters.
                </p>
              ) : (
                monthEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className="w-full text-left p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-3 hover:border-[#7357D9]/40 transition cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#142B50]">{ev.recruitmentTitle}</p>
                      <p className="text-xs text-[#78849A]">{ev.label}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          EVENT_COLORS[ev.eventType].cls
                        }`}
                      >
                        {EVENT_COLORS[ev.eventType].label}
                      </span>
                      <span className="text-xs font-mono text-[#142B50]">{ev.date}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </ClayCard>

        {/* Right: Event Details + Upcoming */}
        <div className="lg:col-span-4 space-y-4">
          <ClayCard className="space-y-3">
            <h2 className="text-base font-bold text-[#142B50]">Event Details</h2>
            {selectedEvent ? (
              <div className="space-y-3 text-sm">
                <span
                  className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                    EVENT_COLORS[selectedEvent.eventType].cls
                  }`}
                >
                  {EVENT_COLORS[selectedEvent.eventType].label}
                </span>
                <p className="font-bold text-[#142B50]">{selectedEvent.recruitmentTitle}</p>
                <p className="text-xs text-[#78849A]">
                  {selectedEvent.label} · {selectedEvent.date}
                  {selectedEvent.isTentative ? " (Tentative)" : ""}
                </p>
                <Link
                  href={`/jobs/${selectedEvent.recruitmentSlug}`}
                  className="inline-block text-xs font-semibold text-[#7357D9] hover:underline"
                >
                  Open Recruitment Profile →
                </Link>
              </div>
            ) : (
              <p className="text-xs text-[#78849A]">
                Click any date marker on the calendar to inspect its recruitment details.
              </p>
            )}
          </ClayCard>

          <ClayCard className="space-y-3">
            <h2 className="text-base font-bold text-[#142B50]">Upcoming Milestones</h2>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {allEvents
                .filter((e) => e.date >= "2026-12-01")
                .slice(0, 8)
                .map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className="w-full text-left p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <span className="font-semibold text-[#142B50] truncate">
                      {ev.recruitmentTitle}
                    </span>
                    <span className="font-mono text-[#7357D9] shrink-0">{ev.date}</span>
                  </button>
                ))}
            </div>
          </ClayCard>
        </div>
      </div>
    </AppShell>
  );
}
