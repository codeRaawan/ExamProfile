"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, AlertTriangle, CheckCircle2, ExternalLink, Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { VerificationStatus } from "@/types/examprofile";

interface MonitoredSourceRow {
  id: string;
  organizationId: string;
  recruitmentId: string;
  label: string;
  url: string;
  sourceKind: string;
  lastCheckStatus: string;
}

interface OfficialEventRow {
  id: string;
  recruitmentId: string;
  title: string;
  summary: string;
  eventType: string;
  officialSourceUrl: string;
  verificationStatus: VerificationStatus;
  detectionTimestamp: string;
}

export default function AdminMonitoringPage() {
  const [sources, setSources] = useState<MonitoredSourceRow[]>([]);
  const [events, setEvents] = useState<OfficialEventRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("https://ssc.gov.in");
  const [recruitmentId, setRecruitmentId] = useState("rec-ssc-cgl-2026");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/monitoring");
    if (!res.ok) return;
    const data = await res.json();
    setSources(data.sources ?? []);
    setEvents(data.events ?? []);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/monitoring", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_source",
        organizationId: "org-ssc",
        recruitmentId,
        label,
        url,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to add source.");
      return;
    }
    setLabel("");
    await load();
  };

  const handleReviewEvent = async (eventId: string, verificationStatus: "VERIFIED" | "UNVERIFIED") => {
    await fetch("/api/admin/monitoring", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "review_event", eventId, verificationStatus }),
    });
    await load();
  };

  const failedChecks = sources.filter((s) => s.lastCheckStatus === "FAILED").length;
  const pendingReview = events.filter((e) => e.verificationStatus !== "VERIFIED").length;

  return (
    <AdminShell
      title="Monitoring & Notifications"
      subtitle="Method A public official source monitoring — detected events never auto-overwrite published DRPE data"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Monitored Sources</span>
          <span className="text-2xl font-extrabold text-[#142B50]">{sources.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Detected Changes</span>
          <span className="text-2xl font-extrabold text-[#7357D9]">{events.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Pending Review</span>
          <span className="text-2xl font-extrabold text-[#E6A23C]">{pendingReview}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Failed Checks</span>
          <span className="text-2xl font-extrabold text-[#DB5262]">{failedChecks}</span>
        </ClayCard>
      </div>

      <ClayCard className="space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#7357D9]" />
          <h2 className="text-sm font-extrabold text-[#142B50]">Add Public Official Source</h2>
        </div>
        {error && <p className="text-xs font-semibold text-[#DB5262]">{error}</p>}
        <form onSubmit={handleAddSource} className="grid sm:grid-cols-4 gap-2.5 text-xs">
          <input
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Source label (e.g. SSC Notice Board)"
            className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          />
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://ssc.gov.in"
            className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          />
          <input
            required
            value={recruitmentId}
            onChange={(e) => setRecruitmentId(e.target.value)}
            placeholder="Recruitment ID"
            className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
          />
          <ClayButton type="submit" size="sm">
            <Plus className="h-3.5 w-3.5" /> Add Source
          </ClayButton>
        </form>
      </ClayCard>

      <ClayCard className="space-y-3">
        <h2 className="text-sm font-extrabold text-[#142B50]">Recent Detected Changes</h2>
        {events.length === 0 ? (
          <p className="text-xs text-[#78849A]">No detected official change events yet.</p>
        ) : (
          <div className="space-y-2.5 text-xs">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#E6A23C]" />
                    <span className="font-bold text-[#142B50]">{ev.title}</span>
                    <VerificationBadge status={ev.verificationStatus} />
                  </div>
                  <p className="text-[#78849A]">{ev.summary}</p>
                  <a
                    href={ev.officialSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7357D9]"
                  >
                    Source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex gap-2">
                  <ClayButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleReviewEvent(ev.id, "VERIFIED")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Reviewed
                  </ClayButton>
                  <Link href={`/admin/studio?cycle=${encodeURIComponent(ev.recruitmentId)}`}>
                    <ClayButton size="sm">Update in Studio</ClayButton>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </AdminShell>
  );
}
