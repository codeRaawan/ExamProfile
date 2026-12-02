"use client";

import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Info,
  XCircle,
} from "lucide-react";
import {
  ApplicationStatus,
  EligibilityOutcome,
  RecruitmentStatus,
  VerificationStatus,
} from "@/types/examprofile";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function ClayCard({
  children,
  className,
  soft = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { soft?: boolean }) {
  return (
    <div
      className={cn(soft ? "clay-card-soft p-5" : "clay-card p-5 sm:p-6", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function ClayButton({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "navy" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const sizeStyles = {
    sm: "px-4 py-2 text-xs font-semibold rounded-full",
    md: "px-5 py-2.5 text-sm font-semibold rounded-full",
    lg: "px-7 py-3.5 text-sm font-semibold rounded-full",
  }[size];

  const variantStyles = {
    primary: "clay-button-primary",
    navy: "clay-button-navy",
    secondary: "clay-button-secondary",
    ghost: "bg-transparent text-[#17243A] hover:bg-[#F0ECFF]/80 transition",
    danger:
      "bg-gradient-to-br from-[#e46372] to-[#c94152] text-white border border-white/30 shadow-[6px_8px_16px_rgba(219,82,98,0.35),inset_3px_3px_7px_rgba(255,255,255,0.35),inset_-3px_-4px_8px_rgba(120,20,35,0.3)] hover:-translate-y-0.5 transition",
  }[variant];

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        sizeStyles,
        variantStyles,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function RecruitmentStatusBadge({ status }: { status: RecruitmentStatus }) {
  const map: Record<RecruitmentStatus, { label: string; cls: string }> = {
    ACTIVE: {
      label: "Active",
      cls: "bg-[#239B76]/12 text-[#239B76] border-[#239B76]/25",
    },
    UPCOMING: {
      label: "Upcoming",
      cls: "bg-[#7357D9]/12 text-[#7357D9] border-[#7357D9]/25",
    },
    CLOSED: {
      label: "Closed",
      cls: "bg-[#78849A]/12 text-[#78849A] border-[#78849A]/25",
    },
    RESULT_ANNOUNCED: {
      label: "Result Out",
      cls: "bg-[#E6A23C]/15 text-[#b57918] border-[#E6A23C]/30",
    },
    ARCHIVED: {
      label: "Archived",
      cls: "bg-[#DB5262]/12 text-[#DB5262] border-[#DB5262]/25",
    },
  };
  const item = map[status];
  return (
    <span
      className={cn(
        "clay-pill inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold",
        item.cls
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {item.label}
    </span>
  );
}

export function EligibilityBadge({ status }: { status: EligibilityOutcome }) {
  const config: Record<
    EligibilityOutcome,
    { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    ELIGIBLE: {
      label: "Eligible",
      cls: "bg-[#239B76]/12 text-[#239B76] border-[#239B76]/25",
      Icon: CheckCircle2,
    },
    POTENTIALLY_ELIGIBLE: {
      label: "Potentially Eligible",
      cls: "bg-[#E6A23C]/15 text-[#b57918] border-[#E6A23C]/30",
      Icon: AlertCircle,
    },
    INELIGIBLE: {
      label: "Ineligible",
      cls: "bg-[#DB5262]/12 text-[#DB5262] border-[#DB5262]/25",
      Icon: XCircle,
    },
    INSUFFICIENT_INFORMATION: {
      label: "Needs Profile Info",
      cls: "bg-[#78849A]/12 text-[#78849A] border-[#78849A]/25",
      Icon: HelpCircle,
    },
  };
  const { label, cls, Icon } = config[status];
  return (
    <span
      className={cn(
        "clay-pill inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold",
        cls
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const labels: Record<ApplicationStatus, { label: string; cls: string }> = {
    INTERESTED: { label: "Interested", cls: "bg-[#F0ECFF] text-[#7357D9] border-[#7357D9]/25" },
    NOT_APPLIED: { label: "Not Applied", cls: "bg-[#F3F5FA] text-[#78849A] border-[#E8EBF3]" },
    APPLIED: { label: "Applied", cls: "bg-[#142B50]/10 text-[#142B50] border-[#142B50]/20" },
    ADMIT_CARD_RELEASED: {
      label: "Admit Card Out",
      cls: "bg-[#7357D9]/15 text-[#7357D9] border-[#7357D9]/30",
    },
    EXAMINATION_SCHEDULED: {
      label: "Exam Scheduled",
      cls: "bg-[#E6A23C]/15 text-[#b57918] border-[#E6A23C]/30",
    },
    APPEARED: { label: "Appeared", cls: "bg-[#142B50]/10 text-[#142B50] border-[#142B50]/20" },
    RESULT_AWAITED: {
      label: "Result Awaited",
      cls: "bg-[#E6A23C]/15 text-[#b57918] border-[#E6A23C]/30",
    },
    SELECTED: { label: "Selected", cls: "bg-[#239B76]/15 text-[#239B76] border-[#239B76]/30" },
    REJECTED: { label: "Rejected", cls: "bg-[#DB5262]/15 text-[#DB5262] border-[#DB5262]/30" },
  };
  const item = labels[status];
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border",
        item.cls
      )}
    >
      {item.label}
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const map: Record<VerificationStatus, { label: string; cls: string }> = {
    VERIFIED: { label: "Verified Source", cls: "bg-[#239B76]/12 text-[#239B76]" },
    UNVERIFIED: { label: "Unverified", cls: "bg-[#E6A23C]/15 text-[#b57918]" },
    ILLUSTRATIVE_DEMO: {
      label: "DEMO DATA — NOT OFFICIAL",
      cls: "bg-[#F0ECFF] text-[#7357D9]",
    },
  };
  const item = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
        item.cls
      )}
    >
      <Info className="h-3 w-3" />
      {item.label}
    </span>
  );
}

export function DemoDataNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className={cn(
        "clay-inset-violet flex items-start gap-2.5 rounded-[20px] text-[#142B50]",
        compact ? "px-3.5 py-2.5 text-xs" : "px-4 py-3.5 text-xs sm:text-sm"
      )}
    >
      <Clock className="h-4 w-4 text-[#7357D9] shrink-0 mt-0.5" />
      <p>
        <strong className="font-semibold">DEMO DATA — NOT OFFICIAL:</strong> All recruitment
        figures, dates, cutoffs, and eligibility rules in this prototype are illustrative
        demonstration datasets. Always verify with official government notifications before
        applying.
      </p>
    </div>
  );
}
