"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  ListOrdered,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  ApplicationStatusBadge,
  ClayButton,
  ClayCard,
  EligibilityBadge,
  RecruitmentStatusBadge,
} from "@/components/ui/ClayPrimitives";
import { PendingConfirmationsCard } from "@/components/monitoring/PendingConfirmationsCard";
import { useExamProfile } from "@/context/ExamProfileContext";
import { evaluateEligibility } from "@/lib/eligibilityEngine";
import { MONITORING_EVENT_LABELS } from "@/lib/monitoringEngine";

export default function MyJobsPage() {
  const {
    recruitments,
    applications,
    watchlist,
    reminders,
    notifications,
    confirmationPrompts,
    timelineEntries,
    profile,
    markAsApplied,
    removeFromWatchlist,
    deleteReminder,
  } = useExamProfile();

  const [sectionTab, setSectionTab] = useState<"all" | "applied" | "interested">("all");
  const recMap = useMemo(() => new Map(recruitments.map((r) => [r.id, r])), [recruitments]);

  const appliedList = useMemo(
    () =>
      applications.filter(
        (a) => a.status !== "INTERESTED" && a.status !== "NOT_APPLIED"
      ),
    [applications]
  );

  const watchlistRecs = useMemo(() => {
    const appliedIds = new Set(appliedList.map((a) => a.recruitmentId));
    return watchlist
      .filter((w) => !appliedIds.has(w.recruitmentId))
      .map((w) => ({
        item: w,
        rec: recMap.get(w.recruitmentId),
      }))
      .filter((x) => Boolean(x.rec));
  }, [watchlist, appliedList, recMap]);

  return (
    <AppShell
      title="My Jobs"
      subtitle="Separate tracking for submitted applications and interested watchlist opportunities"
    >
      <PendingConfirmationsCard compact />

      {/* Section Switcher + Preference Manager Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 bg-white p-1.5 rounded-[16px] border border-[#E8EBF3]">
          {(
            [
              ["all", `All (${appliedList.length + watchlistRecs.length})`],
              ["applied", `Applied (${appliedList.length})`],
              ["interested", `Interested / Watchlist (${watchlistRecs.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSectionTab(key)}
              className={`px-3.5 py-2 rounded-[12px] text-xs font-semibold transition cursor-pointer ${
                sectionTab === key
                  ? "clay-inset-violet text-[#7357D9]"
                  : "text-[#78849A] hover:text-[#142B50]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Link href="/my-jobs/preferences">
          <ClayButton variant="secondary" size="sm">
            <ListOrdered className="h-4 w-4 text-[#7357D9]" />
            Post Preference Manager
          </ClayButton>
        </Link>
      </div>

      {/* SECTION 1: APPLIED */}
      {(sectionTab === "all" || sectionTab === "applied") && (
        <section aria-labelledby="applied-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-[#239B76]" />
            <h2 id="applied-heading" className="text-xl font-bold text-[#142B50]">
              Applied ({appliedList.length})
            </h2>
          </div>

          {appliedList.length === 0 ? (
            <ClayCard className="p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#142B50]">No submitted applications yet</p>
              <p className="text-xs text-[#78849A]">
                Use &ldquo;Mark as Applied&rdquo; on any recruitment in Explore Jobs to start
                individual tracking.
              </p>
              <Link href="/jobs" className="inline-block pt-2">
                <ClayButton variant="primary" size="sm">Explore Jobs</ClayButton>
              </Link>
            </ClayCard>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {appliedList.map((app) => {
                const rec = recMap.get(app.recruitmentId);
                const pendingCount = confirmationPrompts.filter(
                  (p) => p.recruitmentId === app.recruitmentId && p.status === "PENDING"
                ).length;
                const recTimeline = timelineEntries
                  .filter((t) => t.recruitmentId === app.recruitmentId)
                  .slice(0, 2);

                return (
                  <ClayCard key={app.id} className="space-y-3 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/my-jobs/${app.id}`}
                            className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition block truncate"
                          >
                            {rec?.title ?? app.recruitmentId}
                          </Link>
                          <p className="text-xs text-[#78849A]">
                            Applied: {app.applicationDate || "Date not set"} ·{" "}
                            {app.applicationNumber ? `App #${app.applicationNumber}` : "No App #"}
                          </p>
                        </div>
                        <ApplicationStatusBadge status={app.status} />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8F9FD] p-3 rounded-[14px] border border-[#E8EBF3]">
                        <div>
                          <span className="text-[#78849A] block">Last Official Update</span>
                          <span className="font-semibold text-[#7357D9]">
                            {app.officialEventStatus
                              ? MONITORING_EVENT_LABELS[app.officialEventStatus]
                              : "Monitoring active"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#78849A] block">Exam Window</span>
                          <span className="font-semibold text-[#142B50]">
                            {rec?.examDateText ?? "TBA"}
                          </span>
                        </div>
                      </div>

                      {pendingCount > 0 && (
                        <div className="px-3 py-2 rounded-[12px] bg-[#E6A23C]/15 text-[#b57918] text-xs font-semibold">
                          {pendingCount} pending confirmation question(s) awaiting your answer.
                        </div>
                      )}

                      {recTimeline.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[11px] font-semibold uppercase text-[#78849A]">
                            Recent Timeline
                          </p>
                          {recTimeline.map((tl) => (
                            <p key={tl.id} className="text-xs text-[#17243A] truncate">
                              • {tl.title} ({tl.timestamp.slice(0, 10)})
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#E8EBF3]">
                      <Link
                        href={`/my-jobs/preferences?rec=${app.recruitmentId}`}
                        className="text-xs font-semibold text-[#78849A] hover:text-[#142B50]"
                      >
                        Post Preferences
                      </Link>
                      <Link href={`/my-jobs/${app.id}`}>
                        <ClayButton variant="primary" size="sm">
                          Tracking Details <ArrowRight className="h-3.5 w-3.5" />
                        </ClayButton>
                      </Link>
                    </div>
                  </ClayCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: INTERESTED / WATCHLIST */}
      {(sectionTab === "all" || sectionTab === "interested") && (
        <section aria-labelledby="interested-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#7357D9]" />
            <h2 id="interested-heading" className="text-xl font-bold text-[#142B50]">
              Interested / Watchlist ({watchlistRecs.length})
            </h2>
          </div>

          {watchlistRecs.length === 0 ? (
            <ClayCard className="p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#142B50]">Your watchlist is empty</p>
              <p className="text-xs text-[#78849A]">
                Click &ldquo;Add to Watchlist&rdquo; on any recruitment in Explore Jobs to monitor
                official updates here.
              </p>
            </ClayCard>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {watchlistRecs.map(({ item, rec }) => {
                if (!rec) return null;
                const evalRes = evaluateEligibility(profile, rec);
                const recNotifs = notifications.filter(
                  (n) => n.recruitmentId === rec.id && !n.dismissed
                );

                return (
                  <ClayCard key={item.id} className="space-y-3 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/jobs/${rec.slug}`}
                          className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition"
                        >
                          {rec.title}
                        </Link>
                        <RecruitmentStatusBadge status={rec.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <EligibilityBadge status={evalRes.overallStatus} />
                        <span className="text-xs text-[#78849A]">
                          Apply Window: {rec.applicationStart} → {rec.applicationEnd}
                        </span>
                      </div>

                      {recNotifs.length > 0 && (
                        <div className="p-2.5 rounded-[12px] bg-[#F0ECFF]/70 text-xs text-[#142B50]">
                          <strong>Latest Update:</strong> {recNotifs[0].title}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8EBF3]">
                      <button
                        type="button"
                        onClick={() => removeFromWatchlist(rec.id)}
                        className="text-xs font-semibold text-[#DB5262] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>

                      <ClayButton
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => markAsApplied({ recruitmentId: rec.id })}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Convert to Applied
                      </ClayButton>
                    </div>
                  </ClayCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Independent Reminders Section */}
      <ClayCard className="space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4.5 w-4.5 text-[#E6A23C]" />
          <h2 className="text-base font-bold text-[#142B50]">
            Independent Recruitment Reminders ({reminders.length})
          </h2>
        </div>
        {reminders.length === 0 ? (
          <p className="text-xs text-[#78849A]">No custom reminders set.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-[#142B50]">{rem.title}</p>
                  <p className="text-[#7357D9] font-semibold mt-0.5">{rem.reminderDate}</p>
                  {rem.note && <p className="text-[#78849A] mt-1">{rem.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => deleteReminder(rem.id)}
                  aria-label="Delete reminder"
                  className="text-[#DB5262] hover:bg-[#DB5262]/10 p-1.5 rounded-[8px] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </AppShell>
  );
}
