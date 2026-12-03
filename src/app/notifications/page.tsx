"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { CandidateNotificationPreferences } from "@/lib/notifications/personalizedNotifications";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

interface NotificationFeedItem {
  id: string;
  eventId: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  eventType: string;
  title: string;
  message: string;
  sourceUrl: string | null;
  sourceVerificationStatus: string;
  targetTab: string | null;
  recruitmentId: string;
  recruitmentSlug: string;
  recruitmentTitle: string;
  organizationShortName: string;
  organizationName: string;
  examinationShortName: string;
}

const EVENT_TYPE_OPTIONS = [
  "ALL",
  "NEW_RECRUITMENT_NOTIFICATION",
  "APPLICATION_START_DATE_ANNOUNCED",
  "APPLICATION_DEADLINE_CHANGED",
  "APPLICATION_DEADLINE_EXTENDED",
  "APPLICATION_DEADLINE_APPROACHING",
  "VACANCY_UPDATED",
  "ELIGIBILITY_UPDATED",
  "EXAM_DATE_ANNOUNCED",
  "EXAM_DATE_CHANGED",
  "ADMIT_CARD_AVAILABLE",
  "ANSWER_KEY_AVAILABLE",
  "RESULT_DECLARED",
  "CUTOFF_UPDATED",
  "SYLLABUS_UPDATED",
  "OFFICIAL_NOTICE_ADDED",
  "RECRUITMENT_CANCELLED",
];

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationFeedItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [eventType, setEventType] = useState("ALL");
  const [prefs, setPrefs] = useState<CandidateNotificationPreferences>({
    recruitmentUpdates: true,
    deadlineReminders: true,
    examDateReminders: true,
    admitCardAndResultUpdates: true,
  });
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchFeed = async (nextFilter = filter, nextEventType = eventType) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        filter: nextFilter,
        eventType: nextEventType,
        limit: "40",
      });
      const res = await fetch(`/api/v1/me/notifications?${qs.toString()}`, {
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data.data ?? []);
        setUnreadCount(data.unreadCount ?? 0);
        if (data.preferences) setPrefs(data.preferences);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ filter, eventType, limit: "40" });
    fetch(`/api/v1/me/notifications?${qs.toString()}`, { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setItems(data.data ?? []);
        setUnreadCount(data.unreadCount ?? 0);
        if (data.preferences) setPrefs(data.preferences);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, eventType]);

  const markOneRead = async (id: string) => {
    const res = await fetch(`/api/v1/me/notifications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead: true }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, isRead: true } : it)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const markAllRead = async () => {
    const res = await fetch("/api/v1/me/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "MARK_ALL_READ" }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((it) => ({ ...it, isRead: true })));
      setUnreadCount(0);
      setNotice("All notifications marked as read.");
      setTimeout(() => setNotice(null), 2500);
    }
  };

  const savePreferences = async (next: CandidateNotificationPreferences) => {
    setPrefs(next);
    setSavingPrefs(true);
    try {
      const res = await fetch("/api/v1/me/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_PREFERENCES", preferences: next }),
      });
      if (res.ok) {
        setNotice("Notification preferences saved. Your Watchlist & Interested records remain intact.");
        setTimeout(() => setNotice(null), 3000);
      }
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <AppShell
      title="Recruitment Notifications"
      subtitle="Personalized updates only for recruitments you marked Interested or added to your Watchlist"
    >
      {notice && (
        <div className="p-3.5 rounded-[14px] bg-[#179469]/10 text-[#179469] text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Controls & Filters */}
      <ClayCard className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "unread", "read"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-[14px] text-xs font-bold capitalize cursor-pointer ${
                filter === f
                  ? "bg-[#142B50] text-white"
                  : "bg-[#F3F5FA] text-[#4F5D75] hover:bg-[#E8EBF3]"
              }`}
            >
              {f} {f === "unread" ? `(${unreadCount})` : ""}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by event type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="px-3 py-2 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3] text-xs font-semibold text-[#142B50] min-w-0 max-w-full"
          >
            {EVENT_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t === "ALL" ? "All Event Types" : t.replace(/_/g, " ")}
              </option>
            ))}
          </select>

          <ClayButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </ClayButton>
        </div>
      </ClayCard>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Feed */}
        <div className="lg:col-span-8 min-w-0 space-y-3">
          {loading ? (
            <ClayCard className="p-6 text-sm text-[#78849A]">
              Loading personalized notifications...
            </ClayCard>
          ) : items.length === 0 ? (
            <ClayCard className="p-8 text-center space-y-3">
              <Bell className="h-8 w-8 text-[#7357D9] mx-auto" />
              <h2 className="text-base font-bold text-[#142B50]">
                No recruitment notifications yet
              </h2>
              <p className="text-xs sm:text-sm text-[#78849A] max-w-md mx-auto">
                You will only receive notifications for recruitments you explicitly mark as
                <strong> Interested</strong> or add to your <strong>Watchlist</strong>. Selecting
                an exam in your profile will never auto-subscribe you.
              </p>
              <Link href="/jobs" className="inline-block">
                <ClayButton variant="primary" size="sm">
                  Explore Recruitments
                </ClayButton>
              </Link>
            </ClayCard>
          ) : (
            items.map((item) => (
              <ClayCard
                key={item.id}
                className={`p-4 space-y-2.5 border ${
                  item.isRead
                    ? "bg-white border-[#E8EBF3]"
                    : "bg-[#F0ECFF]/40 border-[#7357D9]/35"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#142B50] text-white text-[11px] font-bold">
                      {item.organizationShortName}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F0ECFF] text-[#7357D9] text-[11px] font-bold">
                      {item.eventType.replace(/_/g, " ")}
                    </span>
                    {item.sourceVerificationStatus === "VERIFIED" && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#179469]">
                        <ShieldCheck className="h-3.5 w-3.5" /> Official Verified
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#78849A]">
                    {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#142B50]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#4F5D75] mt-1">{item.message}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8EBF3]">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/jobs/${item.recruitmentSlug}`}
                      onClick={() => {
                        if (!item.isRead) void markOneRead(item.id);
                      }}
                      className="text-xs font-bold text-[#7357D9] hover:underline"
                    >
                      Open {item.recruitmentTitle} →
                    </Link>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F5D75] hover:text-[#142B50]"
                      >
                        Official Source <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => markOneRead(item.id)}
                      className="text-xs font-semibold text-[#142B50] hover:text-[#7357D9] cursor-pointer"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </ClayCard>
            ))
          )}
        </div>

        {/* Candidate Notification Preferences */}
        <ClayCard className="lg:col-span-4 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#7357D9]" />
            <h2 className="text-sm font-bold text-[#142B50]">Notification Preferences</h2>
          </div>
          <p className="text-xs text-[#78849A]">
            Control which update categories you receive for your Interested &amp; Watchlisted
            recruitments. Disabling a category does not remove your Watchlist.
          </p>

          <div className="space-y-3 text-xs font-semibold text-[#142B50]">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>Recruitment Updates</span>
              <input
                type="checkbox"
                disabled={savingPrefs}
                checked={prefs.recruitmentUpdates}
                onChange={(e) =>
                  savePreferences({ ...prefs, recruitmentUpdates: e.target.checked })
                }
                className="h-4 w-4 accent-[#7357D9]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>Deadline Reminders</span>
              <input
                type="checkbox"
                disabled={savingPrefs}
                checked={prefs.deadlineReminders}
                onChange={(e) =>
                  savePreferences({ ...prefs, deadlineReminders: e.target.checked })
                }
                className="h-4 w-4 accent-[#7357D9]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>Exam Date Reminders</span>
              <input
                type="checkbox"
                disabled={savingPrefs}
                checked={prefs.examDateReminders}
                onChange={(e) =>
                  savePreferences({ ...prefs, examDateReminders: e.target.checked })
                }
                className="h-4 w-4 accent-[#7357D9]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>Admit Card &amp; Result Updates</span>
              <input
                type="checkbox"
                disabled={savingPrefs}
                checked={prefs.admitCardAndResultUpdates}
                onChange={(e) =>
                  savePreferences({ ...prefs, admitCardAndResultUpdates: e.target.checked })
                }
                className="h-4 w-4 accent-[#7357D9]"
              />
            </label>
          </div>
        </ClayCard>
      </div>
    </AppShell>
  );
}
