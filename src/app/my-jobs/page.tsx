"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  ListOrdered,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { BrandLogo } from "@/components/branding/BrandLogo";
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
import { applicationFormSchema } from "@/lib/validation";
import { ApplicationStatus, UserApplication } from "@/types/examprofile";

const STATUS_OPTIONS: Array<{ value: ApplicationStatus; label: string }> = [
  { value: "INTERESTED", label: "Interested" },
  { value: "NOT_APPLIED", label: "Not Applied" },
  { value: "APPLIED", label: "Applied" },
  { value: "ADMIT_CARD_RELEASED", label: "Admit Card Released" },
  { value: "EXAMINATION_SCHEDULED", label: "Examination Scheduled" },
  { value: "APPEARED", label: "Appeared" },
  { value: "RESULT_AWAITED", label: "Result Awaited" },
  { value: "SELECTED", label: "Selected" },
  { value: "REJECTED", label: "Rejected" },
];

type MyJobsTab = "all" | "applied" | "interested" | "watchlist";

function getMilestonesForApplication(app: UserApplication) {
  const statusRank: Record<ApplicationStatus, number> = {
    NOT_APPLIED: 0,
    INTERESTED: 0,
    APPLIED: 1,
    ADMIT_CARD_RELEASED: 2,
    EXAMINATION_SCHEDULED: 3,
    APPEARED: 3,
    RESULT_AWAITED: 4,
    SELECTED: 5,
    REJECTED: 5,
  };
  const rank = statusRank[app.status] ?? 1;
  const official = app.officialEventStatus;

  return [
    {
      label: "Applied",
      done: rank >= 1,
    },
    {
      label: "Admit Card",
      done: rank >= 2 || official === "ADMIT_CARD_RELEASED",
    },
    {
      label: "Exam",
      done: rank >= 3 || official === "EXAM_DATE_ANNOUNCED",
    },
    {
      label: "Answer Key",
      done: rank >= 4 || official === "ANSWER_KEY_RELEASED",
    },
    {
      label: "Result",
      done: rank >= 5 || official === "RESULT_DECLARED",
    },
    {
      label: "Doc Verification",
      done: app.status === "SELECTED",
    },
  ];
}

function MyJobsContent() {
  const {
    recruitments,
    organizations,
    applications,
    watchlist,
    reminders,
    notifications,
    documents,
    confirmationPrompts,
    timelineEntries,
    profile,
    markAsApplied,
    upsertApplication,
    deleteApplication,
    removeFromWatchlist,
    deleteReminder,
  } = useExamProfile();

  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab") as MyJobsTab | null;
  const [sectionTab, setSectionTab] = useState<MyJobsTab>(
    initialTabParam && ["all", "applied", "interested", "watchlist"].includes(initialTabParam)
      ? initialTabParam
      : "all"
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "ALL">("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<UserApplication | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    recruitmentId: recruitments[0]?.id ?? "",
    status: "APPLIED" as ApplicationStatus,
    applicationNumber: "",
    registrationNumber: "",
    applicationDate: "",
    feePaid: 0,
    notes: "",
    attachedDocIds: [] as string[],
  });

  const recMap = useMemo(() => new Map(recruitments.map((r) => [r.id, r])), [recruitments]);
  const orgMap = useMemo(() => new Map(organizations.map((o) => [o.id, o])), [organizations]);

  const appliedList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications
      .filter((a) => a.status !== "INTERESTED" && a.status !== "NOT_APPLIED")
      .filter((a) => {
        if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
        if (q) {
          const rec = recMap.get(a.recruitmentId);
          const hay = [rec?.title ?? "", a.applicationNumber, a.registrationNumber, a.notes]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [applications, statusFilter, search, recMap]);

  const interestedList = useMemo(
    () =>
      applications
        .filter((a) => a.status === "INTERESTED" || a.status === "NOT_APPLIED")
        .map((app) => ({ app, rec: recMap.get(app.recruitmentId) }))
        .filter((x) => Boolean(x.rec)),
    [applications, recMap]
  );

  const watchlistRecs = useMemo(
    () =>
      watchlist
        .map((w) => ({
          item: w,
          rec: recMap.get(w.recruitmentId),
        }))
        .filter((x) => Boolean(x.rec)),
    [watchlist, recMap]
  );

  const openAddModal = () => {
    setEditingApp(null);
    setFormError(null);
    setFormState({
      recruitmentId: recruitments[0]?.id ?? "",
      status: "APPLIED",
      applicationNumber: "",
      registrationNumber: "",
      applicationDate: new Date().toISOString().slice(0, 10),
      feePaid: 0,
      notes: "",
      attachedDocIds: [],
    });
    setModalOpen(true);
  };

  const openEditModal = (app: UserApplication) => {
    setEditingApp(app);
    setFormError(null);
    setFormState({
      recruitmentId: app.recruitmentId,
      status: app.status,
      applicationNumber: app.applicationNumber,
      registrationNumber: app.registrationNumber,
      applicationDate: app.applicationDate,
      feePaid: app.feePaid,
      notes: app.notes,
      attachedDocIds: app.attachedDocIds,
    });
    setModalOpen(true);
  };

  const handleSaveApplication = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = applicationFormSchema.safeParse(formState);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check application fields.");
      return;
    }
    upsertApplication({
      id: editingApp?.id ?? `app-${Date.now()}`,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    });
    setModalOpen(false);
  };

  return (
    <AppShell
      title="My Jobs"
      subtitle="Unified workspace for Interested, Watchlist, and Applied recruitment tracking"
    >
      <PendingConfirmationsCard compact />

      {/* Category Switcher + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-[16px] border border-[#E8EBF3]">
          {(
            [
              ["all", `All (${appliedList.length + interestedList.length + watchlistRecs.length})`],
              ["interested", `Interested (${interestedList.length})`],
              ["watchlist", `Watchlist (${watchlistRecs.length})`],
              ["applied", `Applied (${appliedList.length})`],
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

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/my-jobs/preferences">
            <ClayButton variant="secondary" size="sm">
              <ListOrdered className="h-4 w-4 text-[#7357D9]" />
              Post Preferences
            </ClayButton>
          </Link>
          <ClayButton variant="primary" size="sm" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add Application
          </ClayButton>
        </div>
      </div>

      {/* SECTION 1: APPLIED (Includes full Tracker milestones & Edit/Delete) */}
      {(sectionTab === "all" || sectionTab === "applied") && (
        <section aria-labelledby="applied-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-[#239B76]" />
              <h2 id="applied-heading" className="text-xl font-bold text-[#142B50]">
                Applied ({appliedList.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#78849A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search applied jobs..."
                  className="pl-8 pr-3 py-2 text-xs bg-white border border-[#E8EBF3] rounded-[12px]"
                />
              </div>
              <select
                aria-label="Filter applied status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | "ALL")}
                className="px-3 py-2 text-xs font-semibold bg-white border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="ALL">All Statuses</option>
                {STATUS_OPTIONS.filter(
                  (o) => o.value !== "INTERESTED" && o.value !== "NOT_APPLIED"
                ).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {appliedList.length === 0 ? (
            <ClayCard className="p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#142B50]">No submitted applications yet</p>
              <p className="text-xs text-[#78849A]">
                Click &ldquo;Add Application&rdquo; or &ldquo;Mark as Applied&rdquo; on any
                Interested or Watchlisted recruitment to track milestones.
              </p>
              <Link href="/jobs" className="inline-block pt-2">
                <ClayButton variant="primary" size="sm">
                  Explore Jobs
                </ClayButton>
              </Link>
            </ClayCard>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {appliedList.map((app) => {
                const rec = recMap.get(app.recruitmentId);
                const org = rec ? orgMap.get(rec.organizationId) : undefined;
                const pendingCount = confirmationPrompts.filter(
                  (p) => p.recruitmentId === app.recruitmentId && p.status === "PENDING"
                ).length;
                const recTimeline = timelineEntries
                  .filter((t) => t.recruitmentId === app.recruitmentId)
                  .slice(0, 2);
                const milestones = getMilestonesForApplication(app);

                return (
                  <ClayCard key={app.id} className="space-y-3 flex flex-col justify-between min-w-0">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <BrandLogo
                            organizationId={org?.id ?? rec?.organizationId}
                            organizationShortName={org?.shortName ?? rec?.category ?? "EP"}
                            organizationName={org?.name}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/my-jobs/${app.id}`}
                              className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition block truncate"
                            >
                              {rec?.title ?? app.recruitmentId}
                            </Link>
                            <p className="text-xs text-[#78849A] truncate">
                              Applied: {app.applicationDate || "Date not set"} ·{" "}
                              {app.applicationNumber ? `App #${app.applicationNumber}` : "No App #"}
                              {app.feePaid > 0 ? ` · Fee ₹${app.feePaid}` : ""}
                            </p>
                          </div>
                        </div>
                        <ApplicationStatusBadge status={app.status} />
                      </div>

                      {/* Milestones Progress */}
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 bg-[#F8F9FD] p-2.5 rounded-[14px] border border-[#E8EBF3]">
                        {milestones.map((m) => (
                          <div
                            key={m.label}
                            className={`px-2 py-1.5 rounded-[10px] text-center text-[10px] font-bold ${
                              m.done
                                ? "bg-[#239B76]/12 text-[#179469]"
                                : "bg-white text-[#78849A] border border-[#E8EBF3]"
                            }`}
                          >
                            {m.label}
                          </div>
                        ))}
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

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8EBF3]">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditModal(app)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#7357D9] hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteApplication(app.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#DB5262] hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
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

      {/* SECTION 2: INTERESTED */}
      {(sectionTab === "all" || sectionTab === "interested") && (
        <section aria-labelledby="interested-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#7357D9]" />
            <h2 id="interested-heading" className="text-xl font-bold text-[#142B50]">
              Interested ({interestedList.length})
            </h2>
          </div>

          {interestedList.length === 0 ? (
            <ClayCard className="p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#142B50]">No Interested recruitments yet</p>
              <p className="text-xs text-[#78849A]">
                Mark any recruitment as Interested to track it here and receive personalized updates.
              </p>
            </ClayCard>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {interestedList.map(({ app, rec }) => {
                if (!rec) return null;
                const evalRes = evaluateEligibility(profile, rec);
                return (
                  <ClayCard key={app.id} className="space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/jobs/${rec.slug}`}
                          className="text-base font-bold text-[#142B50] hover:text-[#7357D9] truncate"
                        >
                          {rec.title}
                        </Link>
                        <EligibilityBadge status={evalRes.overallStatus} />
                      </div>
                      <p className="text-xs text-[#78849A]">
                        Deadline: {rec.applicationEnd} · {app.notes || "Marked Interested"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8EBF3]">
                      <button
                        type="button"
                        onClick={() => deleteApplication(app.id)}
                        className="text-xs font-semibold text-[#DB5262] hover:underline cursor-pointer"
                      >
                        Remove Interested
                      </button>
                      <div className="flex items-center gap-2">
                        <ClayButton
                          variant="secondary"
                          size="sm"
                          onClick={() => openEditModal(app)}
                        >
                          Edit
                        </ClayButton>
                        <ClayButton
                          variant="primary"
                          size="sm"
                          onClick={() => markAsApplied({ recruitmentId: rec.id })}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Applied
                        </ClayButton>
                      </div>
                    </div>
                  </ClayCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: WATCHLIST */}
      {(sectionTab === "all" || sectionTab === "watchlist") && (
        <section aria-labelledby="watchlist-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#7357D9]" />
            <h2 id="watchlist-heading" className="text-xl font-bold text-[#142B50]">
              Watchlist ({watchlistRecs.length})
            </h2>
          </div>

          {watchlistRecs.length === 0 ? (
            <ClayCard className="p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#142B50]">Your watchlist is empty</p>
              <p className="text-xs text-[#78849A]">
                Click &ldquo;Save Job&rdquo; on any recruitment in Explore Jobs to monitor official
                updates here.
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
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/jobs/${rec.slug}`}
                            className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition block truncate"
                          >
                            {rec.title}
                          </Link>
                          <p className="text-xs text-[#78849A]">
                            Added {item.addedAt.slice(0, 10)} · Deadline {rec.applicationEnd}
                          </p>
                        </div>
                        <RecruitmentStatusBadge status={rec.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <EligibilityBadge status={evalRes.overallStatus} />
                        {recNotifs.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F0ECFF] text-[#7357D9]">
                            <Bell className="h-3 w-3" /> {recNotifs.length} alert(s)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8EBF3]">
                      <button
                        type="button"
                        onClick={() => removeFromWatchlist(rec.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#78849A] hover:text-[#DB5262] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>

                      <div className="flex items-center gap-2">
                        <Link href={`/jobs/${rec.slug}`}>
                          <ClayButton variant="secondary" size="sm">
                            View Profile
                          </ClayButton>
                        </Link>
                        <ClayButton
                          variant="primary"
                          size="sm"
                          onClick={() => markAsApplied({ recruitmentId: rec.id })}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark as Applied
                        </ClayButton>
                      </div>
                    </div>
                  </ClayCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 4: PERSONAL REMINDERS */}
      {reminders.length > 0 && (
        <ClayCard className="space-y-3">
          <h3 className="text-base font-bold text-[#142B50]">Custom Study &amp; Form Reminders</h3>
          <div className="space-y-2">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="flex items-center justify-between gap-3 p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#142B50] truncate">{rem.title}</p>
                  <p className="text-xs text-[#78849A]">
                    Due {rem.reminderDate} {rem.note ? `· ${rem.note}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteReminder(rem.id)}
                  className="text-xs text-[#DB5262] font-semibold hover:underline cursor-pointer shrink-0"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </ClayCard>
      )}

      {/* Add / Edit Application Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingApp ? "Edit Application" : "Add Application"}
          className="fixed inset-0 z-50 bg-[#0C1C35]/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <ClayCard className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#142B50]">
                {editingApp ? "Edit Application Details" : "Add Application"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full bg-[#F3F5FA] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-[12px] bg-[#DB5262]/10 text-[#DB5262] text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveApplication} className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Recruitment
                </label>
                <select
                  value={formState.recruitmentId}
                  onChange={(e) => setFormState({ ...formState, recruitmentId: e.target.value })}
                  disabled={Boolean(editingApp)}
                  className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
                >
                  {recruitments.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value as ApplicationStatus })
                    }
                    className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
                  >
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Application Date
                  </label>
                  <input
                    type="date"
                    value={formState.applicationDate}
                    onChange={(e) =>
                      setFormState({ ...formState, applicationDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Application #
                  </label>
                  <input
                    type="text"
                    value={formState.applicationNumber}
                    onChange={(e) =>
                      setFormState({ ...formState, applicationNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Registration #
                  </label>
                  <input
                    type="text"
                    value={formState.registrationNumber}
                    onChange={(e) =>
                      setFormState({ ...formState, registrationNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Fee Paid (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formState.feePaid}
                    onChange={(e) =>
                      setFormState({ ...formState, feePaid: Number(e.target.value || 0) })
                    }
                    className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
                />
              </div>

              {documents.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-[#78849A] block mb-1">
                    Attach Documents
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {documents.map((doc) => {
                      const checked = formState.attachedDocIds.includes(doc.id);
                      return (
                        <label
                          key={doc.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F3F5FA] text-xs cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setFormState({
                                ...formState,
                                attachedDocIds: e.target.checked
                                  ? [...formState.attachedDocIds, doc.id]
                                  : formState.attachedDocIds.filter((id) => id !== doc.id),
                              })
                            }
                          />
                          {doc.title}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <ClayButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </ClayButton>
                <ClayButton type="submit" variant="primary">
                  Save Application
                </ClayButton>
              </div>
            </form>
          </ClayCard>
        </div>
      )}
    </AppShell>
  );
}

export default function MyJobsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="My Jobs" subtitle="Loading your jobs...">
          <ClayCard className="p-6 text-sm text-[#78849A]">Loading My Jobs...</ClayCard>
        </AppShell>
      }
    >
      <MyJobsContent />
    </Suspense>
  );
}
