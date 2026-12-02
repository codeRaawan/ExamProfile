"use client";

import React from "react";
import Link from "next/link";
import { BellRing, CheckCircle2, ExternalLink, X } from "lucide-react";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { MONITORING_EVENT_LABELS } from "@/lib/monitoringEngine";

export function PendingConfirmationsCard({ compact = false }: { compact?: boolean }) {
  const {
    confirmationPrompts,
    confirmationResponses,
    officialEvents,
    recruitments,
    answerConfirmationPrompt,
    dismissConfirmationPrompt,
  } = useExamProfile();

  const pending = confirmationPrompts.filter((p) => p.status === "PENDING");

  if (pending.length === 0 && compact) {
    return null;
  }

  return (
    <ClayCard className="space-y-4 border-[#7357D9]/25">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 clay-icon-tile bg-[#F0ECFF] text-[#7357D9] flex items-center justify-center">
            <BellRing className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#142B50]">
              Pending Student Confirmations ({pending.length})
            </h2>
            <p className="text-xs text-[#78849A]">
              Official announcements only trigger questions — your answer updates your personal
              status.
            </p>
          </div>
        </div>
        {confirmationResponses.length > 0 && (
          <span className="text-xs font-semibold text-[#239B76] bg-[#239B76]/10 px-2.5 py-1 rounded-full">
            {confirmationResponses.length} confirmed
          </span>
        )}
      </div>

      {pending.length === 0 ? (
        <div className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center gap-2.5 text-xs text-[#78849A]">
          <CheckCircle2 className="h-4 w-4 text-[#239B76] shrink-0" />
          <span>All official recruitment announcements for your tracked jobs are confirmed.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map((prompt) => {
            const event = officialEvents.find((e) => e.id === prompt.eventId);
            const rec = recruitments.find((r) => r.id === prompt.recruitmentId);

            return (
              <div
                key={prompt.id}
                className="p-4 rounded-[18px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F0ECFF] text-[#7357D9] text-[11px] font-semibold">
                        Official Event: {MONITORING_EVENT_LABELS[prompt.eventType]}
                      </span>
                      {event && (
                        <a
                          href={event.officialSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#142B50] hover:underline"
                        >
                          {event.sourceOrganization} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#142B50]">{prompt.question}</p>
                    {rec && (
                      <Link
                        href={`/jobs/${rec.slug}`}
                        className="text-xs text-[#78849A] hover:text-[#7357D9] inline-block"
                      >
                        Recruitment: {rec.title}
                      </Link>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => dismissConfirmationPrompt(prompt.id)}
                    aria-label="Dismiss confirmation question"
                    className="h-7 w-7 rounded-full bg-white border border-[#E8EBF3] flex items-center justify-center text-[#78849A] hover:text-[#142B50] cursor-pointer shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {prompt.options.map((opt) => (
                    <ClayButton
                      key={opt.value}
                      type="button"
                      size="sm"
                      variant={opt.suggestedApplicationStatus ? "primary" : "secondary"}
                      onClick={() => answerConfirmationPrompt(prompt.id, opt)}
                    >
                      {opt.label}
                    </ClayButton>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ClayCard>
  );
}
