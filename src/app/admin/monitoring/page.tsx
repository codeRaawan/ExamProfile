"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Plus,
  RefreshCw,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import {
  isOfficialGovernmentUrl,
  MONITORING_EVENT_LABELS,
} from "@/lib/monitoringEngine";
import {
  MonitoredOfficialSource,
  MonitoringEventType,
  MonitoringFrequency,
  MonitoringSourceKind,
} from "@/types/examprofile";

const ALL_EVENT_TYPES = Object.keys(MONITORING_EVENT_LABELS) as MonitoringEventType[];

export default function AdminMonitoringPage() {
  const {
    recruitments,
    organizations,
    monitoredSources,
    officialEvents,
    sourceCheckLogs,
    confirmationPrompts,
    confirmationResponses,
    addMonitoredSource,
    updateMonitoredSource,
    runSourceCheck,
    publishOfficialEvent,
    verifyOfficialEvent,
  } = useExamProfile();

  // Add Source Form
  const [srcLabel, setSrcLabel] = useState("");
  const [srcUrl, setSrcUrl] = useState("https://");
  const [srcRecId, setSrcRecId] = useState(recruitments[0]?.id ?? "");
  const [srcKind, setSrcKind] = useState<MonitoringSourceKind>("OFFICIAL_WEBSITE");
  const [srcFreq, setSrcFreq] = useState<MonitoringFrequency>("1h");
  const [srcError, setSrcError] = useState<string | null>(null);

  // Publish Official Event Form
  const [evSourceId, setEvSourceId] = useState(monitoredSources[0]?.id ?? "");
  const [evType, setEvType] = useState<MonitoringEventType>("ADMIT_CARD_RELEASED");
  const [evTitle, setEvTitle] = useState("");
  const [evSummary, setEvSummary] = useState("");
  const [evFeedback, setEvFeedback] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    const check = isOfficialGovernmentUrl(srcUrl);
    if (!check.valid) {
      setSrcError(check.reason);
      return;
    }
    setSrcError(null);
    const rec = recruitments.find((r) => r.id === srcRecId);
    const newSource: MonitoredOfficialSource = {
      id: `msrc-${Date.now()}`,
      organizationId: rec?.organizationId ?? organizations[0]?.id ?? "org-ssc",
      recruitmentId: srcRecId,
      label: srcLabel.trim() || `${rec?.title ?? "Official"} Source`,
      url: srcUrl.trim(),
      sourceKind: srcKind,
      frequency: srcFreq,
      enabled: true,
      lastCheckedAt: null,
      lastCheckStatus: "NEVER_CHECKED",
      lastHttpStatus: null,
      lastError: null,
    };
    addMonitoredSource(newSource);
    setSrcLabel("");
    setSrcUrl("https://");
  };

  const handleRunCheck = async (sourceId: string) => {
    setCheckingId(sourceId);
    await runSourceCheck(sourceId);
    setCheckingId(null);
  };

  const handlePublishEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const src = monitoredSources.find((s) => s.id === evSourceId);
    if (!src || !evTitle.trim()) return;
    const org = organizations.find((o) => o.id === src.organizationId);

    const res = publishOfficialEvent({
      recruitmentId: src.recruitmentId,
      organizationId: src.organizationId,
      sourceId: src.id,
      officialSourceUrl: src.url,
      sourceOrganization: org?.name ?? "Official Agency",
      publicationTimestamp: new Date().toISOString(),
      eventType: evType,
      title: evTitle.trim(),
      summary: evSummary.trim() || "Official public announcement detected via Method A.",
      verificationStatus: "VERIFIED",
    });

    if (res.duplicate) {
      setEvFeedback("Duplicate event fingerprint detected — skipped duplicate notification.");
    } else {
      setEvFeedback("Official event published and matched to tracking students.");
      setEvTitle("");
      setEvSummary("");
    }
    setTimeout(() => setEvFeedback(null), 3500);
  };

  const failedLogs = sourceCheckLogs.filter((l) => l.status === "FAILED");
  const pendingCount = confirmationPrompts.filter((p) => p.status === "PENDING").length;

  return (
    <AdminShell
      title="Admin · Official Monitoring Engine (Method A)"
      subtitle="Monitor official public sources, verify announcements, and track student confirmations"
    >
      {/* Top Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Monitored Sources</span>
          <span className="text-2xl font-bold text-[#142B50]">{monitoredSources.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Detected Events</span>
          <span className="text-2xl font-bold text-[#7357D9]">{officialEvents.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Failed Source Checks</span>
          <span className="text-2xl font-bold text-[#DB5262]">{failedLogs.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Student Confirmations</span>
          <span className="text-2xl font-bold text-[#239B76]">
            {confirmationResponses.length} answered · {pendingCount} pending
          </span>
        </ClayCard>
      </div>

      {/* Add Official Source + Publish Detected Event */}
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">Add Official Public Source</h2>
          <p className="text-xs text-[#78849A]">
            Only official government/PSU domains (.gov.in, .nic.in, ibps.in, sbi.co.in) are
            accepted.
          </p>
          {srcError && (
            <div className="p-2.5 rounded-[12px] bg-[#DB5262]/10 text-[#DB5262] text-xs font-semibold">
              {srcError}
            </div>
          )}
          <form onSubmit={handleAddSource} className="space-y-2.5 text-sm">
            <input
              type="text"
              required
              placeholder="Source Label (e.g., SSC Notice Board)"
              value={srcLabel}
              onChange={(e) => setSrcLabel(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <input
              type="url"
              required
              placeholder="https://ssc.gov.in"
              value={srcUrl}
              onChange={(e) => setSrcUrl(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <select
              value={srcRecId}
              onChange={(e) => setSrcRecId(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {recruitments.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={srcKind}
                onChange={(e) => setSrcKind(e.target.value as MonitoringSourceKind)}
                className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="OFFICIAL_WEBSITE">Official Website</option>
                <option value="OFFICIAL_NOTIFICATION">Notification Page</option>
                <option value="RSS_FEED">Official RSS Feed</option>
                <option value="PUBLIC_API">Public API</option>
              </select>
              <select
                value={srcFreq}
                onChange={(e) => setSrcFreq(e.target.value as MonitoringFrequency)}
                className="px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="15m">Every 15 mins</option>
                <option value="1h">Every 1 hour</option>
                <option value="6h">Every 6 hours</option>
                <option value="24h">Every 24 hours</option>
              </select>
            </div>
            <ClayButton type="submit" variant="primary" size="sm" className="w-full">
              <Plus className="h-4 w-4" /> Register Official Source
            </ClayButton>
          </form>
        </ClayCard>

        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            Log Detected Official Announcement
          </h2>
          <p className="text-xs text-[#78849A]">
            Deduplicates by event fingerprint and triggers contextual confirmation questions for
            tracking students.
          </p>
          {evFeedback && (
            <div className="p-2.5 rounded-[12px] bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold">
              {evFeedback}
            </div>
          )}
          <form onSubmit={handlePublishEvent} className="space-y-2.5 text-sm">
            <select
              value={evSourceId}
              onChange={(e) => setEvSourceId(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {monitoredSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.url})
                </option>
              ))}
            </select>
            <select
              value={evType}
              onChange={(e) => setEvType(e.target.value as MonitoringEventType)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              {ALL_EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {MONITORING_EVENT_LABELS[t]}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Official Announcement Title"
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <input
              type="text"
              placeholder="Short Summary"
              value={evSummary}
              onChange={(e) => setEvSummary(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            />
            <ClayButton type="submit" variant="navy" size="sm" className="w-full">
              <Activity className="h-4 w-4" /> Publish Official Event & Notify Trackers
            </ClayButton>
          </form>
        </ClayCard>
      </div>

      {/* Monitored Sources Table */}
      <ClayCard className="overflow-x-auto space-y-3">
        <h2 className="text-base font-bold text-[#142B50]">Configured Official Sources</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
              <th className="pb-2">Source & Recruitment</th>
              <th className="pb-2">Frequency</th>
              <th className="pb-2">Enabled</th>
              <th className="pb-2">Last Check</th>
              <th className="pb-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {monitoredSources.map((src) => {
              const rec = recruitments.find((r) => r.id === src.recruitmentId);
              return (
                <tr key={src.id}>
                  <td className="py-3 pr-3">
                    <p className="font-bold text-[#142B50]">{src.label}</p>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#7357D9] inline-flex items-center gap-1 hover:underline"
                    >
                      {src.url} <ExternalLink className="h-3 w-3" />
                    </a>
                    {rec && (
                      <Link
                        href={`/jobs/${rec.slug}`}
                        className="block text-[11px] text-[#78849A] hover:underline"
                      >
                        Affected: {rec.title}
                      </Link>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <select
                      aria-label={`Frequency for ${src.label}`}
                      value={src.frequency}
                      onChange={(e) =>
                        updateMonitoredSource({
                          ...src,
                          frequency: e.target.value as MonitoringFrequency,
                        })
                      }
                      className="px-2 py-1 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[8px]"
                    >
                      <option value="15m">15m</option>
                      <option value="1h">1h</option>
                      <option value="6h">6h</option>
                      <option value="24h">24h</option>
                    </select>
                  </td>
                  <td className="py-3 pr-3">
                    <input
                      type="checkbox"
                      aria-label={`Enable ${src.label}`}
                      checked={src.enabled}
                      onChange={(e) =>
                        updateMonitoredSource({ ...src, enabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#7357D9]"
                    />
                  </td>
                  <td className="py-3 pr-3 text-xs">
                    {src.lastCheckStatus === "OK" ? (
                      <span className="text-[#239B76] font-semibold">
                        OK ({src.lastHttpStatus})
                      </span>
                    ) : src.lastCheckStatus === "FAILED" ? (
                      <span className="text-[#DB5262] font-semibold">
                        FAILED: {src.lastError}
                      </span>
                    ) : (
                      <span className="text-[#78849A]">Never checked</span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <ClayButton
                      variant="secondary"
                      size="sm"
                      disabled={checkingId === src.id || !src.enabled}
                      onClick={() => handleRunCheck(src.id)}
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${checkingId === src.id ? "animate-spin" : ""}`}
                      />
                      Check Now
                    </ClayButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ClayCard>

      {/* Detected Announcements + Classification Correction */}
      <ClayCard className="overflow-x-auto space-y-3">
        <h2 className="text-base font-bold text-[#142B50]">
          Detected Official Announcements & Classification
        </h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
              <th className="pb-2">Announcement</th>
              <th className="pb-2">Event Type</th>
              <th className="pb-2">Verification</th>
              <th className="pb-2 text-right">Fingerprint</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {officialEvents.map((ev) => (
              <tr key={ev.id}>
                <td className="py-3 pr-3">
                  <p className="font-bold text-[#142B50]">{ev.title}</p>
                  <p className="text-xs text-[#78849A]">
                    {ev.sourceOrganization} · Detected {ev.detectionTimestamp.slice(0, 10)}
                  </p>
                </td>
                <td className="py-3 pr-3">
                  <select
                    aria-label={`Event type for ${ev.title}`}
                    value={ev.eventType}
                    onChange={(e) =>
                      verifyOfficialEvent(
                        ev.id,
                        ev.verificationStatus,
                        e.target.value as MonitoringEventType
                      )
                    }
                    className="px-2 py-1 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[8px]"
                  >
                    {ALL_EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {MONITORING_EVENT_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 pr-3">
                  <div className="flex items-center gap-2">
                    <VerificationBadge status={ev.verificationStatus} />
                    <button
                      type="button"
                      onClick={() =>
                        verifyOfficialEvent(
                          ev.id,
                          ev.verificationStatus === "VERIFIED" ? "UNVERIFIED" : "VERIFIED"
                        )
                      }
                      className="text-xs font-semibold text-[#7357D9] hover:underline cursor-pointer"
                    >
                      Toggle
                    </button>
                  </div>
                </td>
                <td className="py-3 text-right font-mono text-[11px] text-[#78849A]">
                  {ev.eventFingerprint}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ClayCard>

      {/* Failed Source Checks + Student Response Stats */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4.5 w-4.5 text-[#DB5262]" />
            <h2 className="text-base font-bold text-[#142B50]">Source Check Logs & Failures</h2>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {sourceCheckLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-bold ${
                      log.status === "OK" ? "text-[#239B76]" : "text-[#DB5262]"
                    }`}
                  >
                    {log.status} {log.httpStatus ? `(HTTP ${log.httpStatus})` : ""}
                  </span>
                  <span className="font-mono text-[#78849A]">
                    {log.checkedAt.slice(0, 19).replace("T", " ")}
                  </span>
                </div>
                <p className="text-[#142B50] truncate mt-0.5">{log.sourceUrl}</p>
                {log.errorMessage && <p className="text-[#DB5262] mt-0.5">{log.errorMessage}</p>}
              </div>
            ))}
          </div>
        </ClayCard>

        <ClayCard className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-[#239B76]" />
            <h2 className="text-base font-bold text-[#142B50]">Student Response Statistics</h2>
          </div>
          {confirmationResponses.length === 0 ? (
            <p className="text-xs text-[#78849A] py-6 text-center">
              No student responses recorded yet. Answer a pending confirmation in Dashboard or
              Applications to see audit statistics here.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {confirmationResponses.map((resp) => (
                <div
                  key={resp.id}
                  className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-[#142B50]">{resp.response}</p>
                    <p className="text-[#78849A]">
                      User: {resp.userId} · Recruitment: {resp.recruitmentId}
                    </p>
                  </div>
                  <span className="font-mono text-[#78849A]">
                    {resp.responseTimestamp.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ClayCard>
      </div>
    </AdminShell>
  );
}
