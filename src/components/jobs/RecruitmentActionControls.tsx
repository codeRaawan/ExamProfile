"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BellPlus, Bookmark, CheckCircle2, ClipboardCheck, X } from "lucide-react";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { Recruitment } from "@/types/examprofile";

export function RecruitmentActionControls({
  recruitment,
  compact = false,
}: {
  recruitment: Recruitment;
  compact?: boolean;
}) {
  const {
    applications,
    watchlist,
    reminders,
    markAsApplied,
    addToWatchlist,
    removeFromWatchlist,
    addReminder,
  } = useExamProfile();

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);

  const [confirmedSubmit, setConfirmedSubmit] = useState(true);
  const [appNumber, setAppNumber] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [appDate, setAppDate] = useState(new Date().toISOString().slice(0, 10));
  const [feePaid, setFeePaid] = useState(recruitment.applicationFeeGen);
  const [applyError, setApplyError] = useState<string | null>(null);

  const [remTitle, setRemTitle] = useState(`${recruitment.title} — Deadline Reminder`);
  const [remDate, setRemDate] = useState(recruitment.applicationEnd);
  const [remNote, setRemNote] = useState("");

  const isApplied = applications.some(
    (a) =>
      a.recruitmentId === recruitment.id &&
      a.status !== "INTERESTED" &&
      a.status !== "NOT_APPLIED"
  );
  const isWatchlisted = watchlist.some((w) => w.recruitmentId === recruitment.id);
  const recReminderCount = reminders.filter((r) => r.recruitmentId === recruitment.id).length;

  const handleConfirmApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedSubmit) {
      setApplyError("Please confirm that you have submitted the application.");
      return;
    }
    const res = markAsApplied({
      recruitmentId: recruitment.id,
      applicationNumber: appNumber,
      registrationNumber: regNumber,
      applicationDate: appDate,
      feePaid,
    });
    if (res.duplicate) {
      setApplyError("This recruitment cycle is already in My Jobs → Applied.");
      return;
    }
    setApplyError(null);
    setApplyModalOpen(false);
  };

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remDate) return;
    addReminder({
      recruitmentId: recruitment.id,
      title: remTitle.trim() || `${recruitment.title} Reminder`,
      reminderDate: remDate,
      note: remNote.trim() || undefined,
    });
    setReminderModalOpen(false);
    setRemNote("");
  };

  return (
    <>
      <div className={`flex flex-wrap items-center gap-2 ${compact ? "" : "gap-2.5"}`}>
        {isApplied ? (
          <Link
            href="/my-jobs"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-[#239B76]/12 text-[#239B76] text-xs font-semibold"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Applied
          </Link>
        ) : (
          <ClayButton
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              setApplyError(null);
              setApplyModalOpen(true);
            }}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Mark as Applied
          </ClayButton>
        )}

        <ClayButton
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            isWatchlisted
              ? removeFromWatchlist(recruitment.id)
              : addToWatchlist(recruitment.id)
          }
          className={isWatchlisted ? "clay-inset-violet text-[#7357D9]" : ""}
        >
          <Bookmark className={`h-3.5 w-3.5 ${isWatchlisted ? "fill-current" : ""}`} />
          {isWatchlisted ? "In Watchlist" : "Add to Watchlist"}
        </ClayButton>

        <ClayButton
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setReminderModalOpen(true)}
        >
          <BellPlus className="h-3.5 w-3.5 text-[#7357D9]" />
          {recReminderCount > 0 ? `Reminder (${recReminderCount})` : "Set Reminder"}
        </ClayButton>
      </div>

      {/* Mark as Applied Confirmation Modal */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0C1C35]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <ClayCard className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#142B50]">Confirm Application Submission</h3>
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                className="h-8 w-8 rounded-full bg-[#F3F5FA] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#78849A]">
              Moving <strong>{recruitment.title}</strong> to <strong>My Jobs → Applied</strong>.
              Optional registration details are stored locally; passwords are never requested.
            </p>

            {applyError && (
              <p className="p-2.5 rounded-[12px] bg-[#DB5262]/10 text-[#DB5262] text-xs font-semibold">
                {applyError}
              </p>
            )}

            <form onSubmit={handleConfirmApply} className="space-y-3 text-sm">
              <label className="flex items-start gap-2.5 p-3 rounded-[14px] bg-[#F0ECFF]/60 border border-[#7357D9]/25 cursor-pointer text-xs font-semibold text-[#142B50]">
                <input
                  type="checkbox"
                  checked={confirmedSubmit}
                  onChange={(e) => setConfirmedSubmit(e.target.checked)}
                  className="mt-0.5 accent-[#7357D9]"
                />
                <span>I confirm that I have submitted my application on the official portal.</span>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Application # (Optional)
                  </label>
                  <input
                    type="text"
                    value={appNumber}
                    onChange={(e) => setAppNumber(e.target.value)}
                    placeholder="e.g. SSC26-..."
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Registration # (Optional)
                  </label>
                  <input
                    type="text"
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Application Date
                  </label>
                  <input
                    type="date"
                    value={appDate}
                    onChange={(e) => setAppDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Fee Paid (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={feePaid}
                    onChange={(e) => setFeePaid(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <ClayButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setApplyModalOpen(false)}
                >
                  Cancel
                </ClayButton>
                <ClayButton type="submit" variant="primary" size="sm">
                  Confirm & Move to Applied
                </ClayButton>
              </div>
            </form>
          </ClayCard>
        </div>
      )}

      {/* Set Reminder Modal */}
      {reminderModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0C1C35]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <ClayCard className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#142B50]">Set Recruitment Reminder</h3>
              <button
                type="button"
                onClick={() => setReminderModalOpen(false)}
                className="h-8 w-8 rounded-full bg-[#F3F5FA] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReminder} className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Quick Pick Official Date
                </label>
                <select
                  onChange={(e) => {
                    const selected = recruitment.dates.find((d) => d.id === e.target.value);
                    if (selected) {
                      setRemDate(selected.date);
                      setRemTitle(`${recruitment.title} — ${selected.label}`);
                    }
                  }}
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                >
                  <option value="">Custom reminder date</option>
                  {recruitment.dates.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label} ({d.date})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Reminder Title
                </label>
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={remDate}
                  onChange={(e) => setRemDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={remNote}
                  onChange={(e) => setRemNote(e.target.value)}
                  placeholder="e.g. Check admit card link"
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <ClayButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setReminderModalOpen(false)}
                >
                  Cancel
                </ClayButton>
                <ClayButton type="submit" variant="primary" size="sm">
                  Save Reminder
                </ClayButton>
              </div>
            </form>
          </ClayCard>
        </div>
      )}
    </>
  );
}
