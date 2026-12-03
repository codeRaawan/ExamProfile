"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PendingConfirmationsCard } from "@/components/monitoring/PendingConfirmationsCard";
import {
  ApplicationStatusBadge,
  ClayButton,
  ClayCard,
  EligibilityBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { BrandLogo } from "@/components/branding/BrandLogo";
import { evaluateEligibility } from "@/lib/eligibilityEngine";
import { calculateProfileCompletion, getRemainingDays } from "@/lib/jobFilters";
import { getDeterministicRecommendations } from "@/lib/recommendationEngine";

export default function DashboardPage() {
  const { profile, recruitments, applications, notifications, organizations } = useExamProfile();

  const orgMap = useMemo(
    () => new Map(organizations.map((o) => [o.id, o])),
    [organizations]
  );

  const activeCatalog = useMemo(
    () => recruitments.filter((r) => r.status !== "ARCHIVED"),
    [recruitments]
  );

  const completion = useMemo(() => calculateProfileCompletion(profile), [profile]);

  const eligibilityStats = useMemo(() => {
    let eligible = 0;
    let potential = 0;
    let ineligible = 0;
    const byId = new Map<string, ReturnType<typeof evaluateEligibility>>();

    activeCatalog.forEach((rec) => {
      const res = evaluateEligibility(profile, rec);
      byId.set(rec.id, res);
      if (res.overallStatus === "ELIGIBLE") eligible += 1;
      else if (res.overallStatus === "POTENTIALLY_ELIGIBLE") potential += 1;
      else if (res.overallStatus === "INELIGIBLE") ineligible += 1;
    });

    return {
      totalMatching: eligible + potential,
      eligible,
      potential,
      ineligible,
      byId,
    };
  }, [activeCatalog, profile]);

  const upcomingDeadlines = useMemo(() => {
    return activeCatalog
      .filter((r) => r.status === "ACTIVE" || r.status === "UPCOMING")
      .map((r) => ({
        rec: r,
        daysLeft: getRemainingDays(r.applicationEnd),
        app: applications.find((a) => a.recruitmentId === r.id),
      }))
      .filter((x) => x.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5);
  }, [activeCatalog, applications]);

  const recommended = useMemo(
    () => getDeterministicRecommendations(profile, activeCatalog, 4),
    [activeCatalog, profile]
  );

  const upcomingExams = useMemo(() => {
    return activeCatalog
      .flatMap((r) =>
        r.dates
          .filter((d) => d.eventType === "EXAM" || d.eventType === "ADMIT_CARD")
          .map((d) => ({ rec: r, dateEvent: d }))
      )
      .filter((item) => getRemainingDays(item.dateEvent.date) >= 0)
      .sort((a, b) => a.dateEvent.date.localeCompare(b.dateEvent.date))
      .slice(0, 4);
  }, [activeCatalog]);

  return (
    <AppShell
      title={`Welcome back, ${profile.fullName.split(" ")[0]}`}
      subtitle="Your personalized government recruitment command center"
    >
      {/* Pending Student Confirmations (Method A Official Monitoring) */}
      <PendingConfirmationsCard compact />

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            href: "/jobs",
            label: "Explore Jobs",
            sub: `${activeCatalog.length} cycles`,
            icon: Briefcase,
            tone: "bg-[#F0ECFF] text-[#7357D9]",
          },
          {
            href: "/eligibility",
            label: "Check Eligibility",
            sub: "Deterministic engine",
            icon: Sparkles,
            tone: "bg-[#239B76]/12 text-[#239B76]",
          },
          {
            href: "/my-jobs?tab=applied",
            label: "View Applications",
            sub: `${applications.length} tracked`,
            icon: ClipboardCheck,
            tone: "bg-[#142B50]/10 text-[#142B50]",
          },
          {
            href: "/calendar",
            label: "Open Calendar",
            sub: `${upcomingDeadlines.length} closing soon`,
            icon: Calendar,
            tone: "bg-[#E6A23C]/15 text-[#b57918]",
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.href} href={action.href}>
              <ClayCard className="p-4 flex items-center gap-3.5 hover:border-[#7357D9]/40 transition">
                <div
                  className={`h-11 w-11 clay-icon-tile flex items-center justify-center shrink-0 ${action.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#142B50] truncate">{action.label}</p>
                  <p className="text-xs text-[#78849A] truncate">{action.sub}</p>
                </div>
              </ClayCard>
            </Link>
          );
        })}
      </div>

      {/* Top Row: Profile Completion + Eligibility Summary */}
      <div className="grid lg:grid-cols-12 gap-5">
        <ClayCard className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#78849A]">
                Profile Completion
              </p>
              <h2 className="text-xl font-bold text-[#142B50] mt-1">
                {completion.percentage}% Complete
              </h2>
            </div>
            <div className="h-10 w-10 clay-icon-tile bg-[#F0ECFF] text-[#7357D9] flex items-center justify-center">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="w-full h-3 rounded-full bg-[#F3F5FA] overflow-hidden border border-[#E8EBF3]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#142B50] to-[#7357D9] transition-all duration-500"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 text-xs text-[#78849A]">
            <span>
              {completion.missingFields.length === 0
                ? "All core eligibility fields are filled."
                : `Missing: ${completion.missingFields.slice(0, 2).join(", ")}`}
            </span>
            <Link href="/profile" className="font-semibold text-[#7357D9] hover:underline shrink-0">
              Edit Profile →
            </Link>
          </div>
        </ClayCard>

        <ClayCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#78849A]">
                Eligibility Summary (Demo Rules)
              </p>
              <h2 className="text-xl font-bold text-[#142B50] mt-0.5">
                {eligibilityStats.totalMatching} Opportunities Match Your Profile
              </h2>
            </div>
            <Link href="/eligibility">
              <ClayButton variant="secondary" size="sm">
                Run Calculator
              </ClayButton>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-[16px] bg-[#239B76]/10 border border-[#239B76]/20">
              <p className="text-2xl font-bold text-[#239B76]">{eligibilityStats.eligible}</p>
              <p className="text-xs font-semibold text-[#17243A] mt-0.5">Eligible</p>
            </div>
            <div className="p-3.5 rounded-[16px] bg-[#E6A23C]/12 border border-[#E6A23C]/25">
              <p className="text-2xl font-bold text-[#b57918]">{eligibilityStats.potential}</p>
              <p className="text-xs font-semibold text-[#17243A] mt-0.5">Potentially Eligible</p>
            </div>
            <div className="p-3.5 rounded-[16px] bg-[#DB5262]/10 border border-[#DB5262]/20">
              <p className="text-2xl font-bold text-[#DB5262]">{eligibilityStats.ineligible}</p>
              <p className="text-xs font-semibold text-[#17243A] mt-0.5">Ineligible</p>
            </div>
          </div>
        </ClayCard>
      </div>

      {/* Middle Row: Upcoming Deadlines & Application Progress */}
      <div className="grid lg:grid-cols-12 gap-5">
        <ClayCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#142B50]">Upcoming Application Deadlines</h2>
            <Link href="/calendar" className="text-xs font-semibold text-[#7357D9] hover:underline">
              Full Calendar →
            </Link>
          </div>

          <div className="space-y-2.5">
            {upcomingDeadlines.map(({ rec, daysLeft, app }) => (
              <div
                key={rec.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BrandLogo
                    organizationId={rec.organizationId}
                    organizationShortName={orgMap.get(rec.organizationId)?.shortName ?? rec.category}
                    organizationName={orgMap.get(rec.organizationId)?.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <Link
                      href={`/jobs/${rec.slug}`}
                      className="text-sm font-bold text-[#142B50] hover:text-[#7357D9] transition block truncate"
                    >
                      {rec.title}
                    </Link>
                    <p className="text-xs text-[#78849A]">
                      Last Date: {rec.applicationEnd} · {orgMap.get(rec.organizationId)?.shortName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      daysLeft <= 7
                        ? "bg-[#DB5262]/12 text-[#DB5262]"
                        : "bg-[#E6A23C]/15 text-[#b57918]"
                    }`}
                  >
                    {daysLeft}d left
                  </span>
                  {app ? (
                    <ApplicationStatusBadge status={app.status} />
                  ) : (
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-[#E8EBF3] text-[#78849A]">
                      Not Applied
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ClayCard>

        <ClayCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#142B50]">Application Progress</h2>
            <Link
              href="/my-jobs?tab=applied"
              className="text-xs font-semibold text-[#7357D9] hover:underline"
            >
              Manage All →
            </Link>
          </div>

          {applications.length === 0 ? (
            <p className="text-sm text-[#78849A] py-6 text-center">
              No applications tracked yet. Add one from Jobs or My Jobs.
            </p>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 4).map((app) => {
                const rec = recruitments.find((r) => r.id === app.recruitmentId);
                return (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BrandLogo
                        organizationId={rec?.organizationId}
                        organizationShortName={
                          (rec ? orgMap.get(rec.organizationId)?.shortName : undefined) ??
                          rec?.category ??
                          "EP"
                        }
                        organizationName={
                          rec ? orgMap.get(rec.organizationId)?.name : undefined
                        }
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#142B50] truncate">
                          {rec?.title ?? app.recruitmentId}
                        </p>
                        <p className="text-xs text-[#78849A] truncate">
                          {app.applicationNumber ? `App #: ${app.applicationNumber}` : "Draft / Saved"}
                        </p>
                      </div>
                    </div>
                    <ApplicationStatusBadge status={app.status} />
                  </div>
                );
              })}
            </div>
          )}
        </ClayCard>
      </div>

      {/* Recommended Recruitments */}
      <ClayCard className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#142B50]">Recommended Recruitments for You</h2>
            <p className="text-xs text-[#78849A]">
              Filtered by your preferred exams ({profile.preferredExams.join(", ") || "All"}) &
              eligibility
            </p>
          </div>
          <Link href="/jobs" className="text-xs font-semibold text-[#7357D9] hover:underline">
            Explore All →
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {recommended.map(({ recruitment: rec, score, reasons }) => {
            const evalRes = eligibilityStats.byId.get(rec.id);
            return (
              <div
                key={rec.id}
                className="p-4 rounded-[18px] bg-[#F8F9FD] border border-[#E8EBF3] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <VerificationBadge status={rec.verificationStatus} />
                    <span className="text-[11px] font-bold text-[#7357D9] bg-[#F0ECFF] px-2.5 py-0.5 rounded-full">
                      Match Score: {score}
                    </span>
                  </div>
                  <Link
                    href={`/jobs/${rec.slug}`}
                    className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition block"
                  >
                    {rec.title}
                  </Link>
                  <p className="text-xs text-[#78849A]">
                    {rec.totalVacancies.toLocaleString("en-IN")} vacancies · {rec.payLevel} · Due{" "}
                    {rec.applicationEnd}
                  </p>
                  <p className="text-[11px] text-[#17243A] bg-white px-2.5 py-1.5 rounded-[10px] border border-[#E8EBF3]">
                    <strong>Why matched:</strong> {reasons.slice(0, 2).join(" · ")}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E8EBF3]">
                  {evalRes && <EligibilityBadge status={evalRes.overallStatus} />}
                  <Link
                    href={`/jobs/${rec.slug}`}
                    className="text-xs font-semibold text-[#7357D9] inline-flex items-center gap-1 hover:underline"
                  >
                    View Details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </ClayCard>

      {/* Bottom Row: Latest Notifications & Upcoming Examination Schedule */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-lg font-bold text-[#142B50]">Latest Notifications</h2>
          </div>
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.href ?? "/jobs"}
                className="block p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] hover:border-[#7357D9]/40 transition"
              >
                <p className="text-sm font-bold text-[#142B50]">{n.title}</p>
                <p className="text-xs text-[#78849A] mt-0.5">{n.message}</p>
              </Link>
            ))}
          </div>
        </ClayCard>

        <ClayCard className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-[#239B76]" />
            <h2 className="text-lg font-bold text-[#142B50]">Upcoming Examination Schedule</h2>
          </div>
          <div className="space-y-2.5">
            {upcomingExams.map(({ rec, dateEvent }) => (
              <div
                key={dateEvent.id}
                className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#142B50] truncate">{rec.title}</p>
                  <p className="text-xs text-[#78849A]">{dateEvent.label}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold shrink-0">
                  {dateEvent.date}
                </span>
              </div>
            ))}
          </div>
        </ClayCard>
      </div>
    </AppShell>
  );
}
