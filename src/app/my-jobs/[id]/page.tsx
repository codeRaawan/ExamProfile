"use client";

import React, { Suspense, use } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, ListOrdered } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ApplicationStatusBadge, ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { PendingConfirmationsCard } from "@/components/monitoring/PendingConfirmationsCard";
import { useExamProfile } from "@/context/ExamProfileContext";
import { MONITORING_EVENT_LABELS } from "@/lib/monitoringEngine";
import { ApplicationStatus } from "@/types/examprofile";

const STATUS_LIST: ApplicationStatus[] = [
  "APPLIED",
  "ADMIT_CARD_RELEASED",
  "EXAMINATION_SCHEDULED",
  "APPEARED",
  "RESULT_AWAITED",
  "SELECTED",
  "REJECTED",
];

function TrackingDetailContent({ id }: { id: string }) {
  const {
    applications,
    recruitments,
    timelineEntries,
    confirmationResponses,
    upsertApplication,
  } = useExamProfile();

  const app = applications.find((a) => a.id === id);
  const rec = app ? recruitments.find((r) => r.id === app.recruitmentId) : undefined;

  if (!app || !rec) {
    return (
      <AppShell title="Application Not Found">
        <ClayCard className="p-8 text-center space-y-3">
          <p className="text-sm text-[#78849A]">Tracked application record not found.</p>
          <Link href="/my-jobs">
            <ClayButton variant="primary" size="sm">Back to My Jobs</ClayButton>
          </Link>
        </ClayCard>
      </AppShell>
    );
  }

  const appTimeline = timelineEntries.filter((t) => t.recruitmentId === rec.id);
  const appResponses = confirmationResponses.filter((r) => r.recruitmentId === rec.id);

  return (
    <AppShell
      title={rec.title}
      subtitle={`Individual Application Tracking · ${rec.advtNumber}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/my-jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#78849A] hover:text-[#142B50]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Jobs
        </Link>
        <div className="flex items-center gap-2">
          <Link href={`/my-jobs/preferences?rec=${rec.id}`}>
            <ClayButton variant="secondary" size="sm">
              <ListOrdered className="h-4 w-4 text-[#7357D9]" /> Post Preferences
            </ClayButton>
          </Link>
          <Link href={`/jobs/${rec.slug}`}>
            <ClayButton variant="primary" size="sm">Open Recruitment Profile</ClayButton>
          </Link>
        </div>
      </div>

      <PendingConfirmationsCard compact />

      <div className="grid lg:grid-cols-12 gap-5">
        <ClayCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#142B50]">Application & Official Status</h2>
            <ApplicationStatusBadge status={app.status} />
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Student-Reported Status</span>
              <select
                value={app.status}
                onChange={(e) =>
                  upsertApplication({
                    ...app,
                    status: e.target.value as ApplicationStatus,
                    lastConfirmationAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="mt-1 w-full px-2.5 py-2 bg-white border border-[#E8EBF3] rounded-[10px] font-semibold text-[#142B50]"
              >
                {STATUS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Official Recruitment Event Status</span>
              <span className="font-bold text-[#7357D9] mt-1.5 block">
                {app.officialEventStatus
                  ? MONITORING_EVENT_LABELS[app.officialEventStatus]
                  : "No event detected yet"}
              </span>
            </div>

            <div className="p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Application / Registration #</span>
              <span className="font-mono font-semibold text-[#142B50] mt-1 block">
                {app.applicationNumber || "—"} / {app.registrationNumber || "—"}
              </span>
            </div>

            <div className="p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Last Student Confirmation</span>
              <span className="font-semibold text-[#142B50] mt-1 block">
                {app.lastConfirmationAt
                  ? app.lastConfirmationAt.slice(0, 19).replace("T", " ")
                  : "Not confirmed"}
              </span>
            </div>
          </div>
        </ClayCard>

        <ClayCard className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Tracking Timeline</h2>
          </div>
          {appTimeline.length === 0 && appResponses.length === 0 ? (
            <p className="text-xs text-[#78849A]">No timeline events recorded yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {appTimeline.map((tl) => (
                <div
                  key={tl.id}
                  className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
                >
                  <p className="font-bold text-[#142B50]">{tl.title}</p>
                  <p className="text-[#78849A]">{tl.detail}</p>
                  <p className="text-[10px] font-mono text-[#78849A] mt-1">
                    {tl.timestamp.slice(0, 19).replace("T", " ")}
                  </p>
                </div>
              ))}
              {appResponses.map((resp) => (
                <div
                  key={resp.id}
                  className="p-3 rounded-[14px] bg-[#F0ECFF]/60 border border-[#7357D9]/20"
                >
                  <p className="font-bold text-[#142B50]">Confirmed: {resp.response}</p>
                  <p className="text-[10px] font-mono text-[#78849A] mt-1">
                    {resp.responseTimestamp.slice(0, 19).replace("T", " ")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </ClayCard>
      </div>
    </AppShell>
  );
}

function MyJobDetailResolver({ params }: { params: Promise<{ id: string }> }) {
  const resolved = use(params);
  return <TrackingDetailContent id={resolved.id} />;
}

export default function MyJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading tracking detail...</div>}>
      <MyJobDetailResolver params={params} />
    </Suspense>
  );
}
