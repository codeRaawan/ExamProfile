"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DynamicProfileRenderer } from "@/features/recruitment-profile/components/DynamicProfileRenderer";
import type { DrpeProfileDocument } from "@/features/recruitment-profile/schemas/drpeSchema";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ClipboardPlus,
  ExternalLink,
  FileText,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { PostEligibilityExplorer } from "@/components/eligibility/PostEligibilityExplorer";
import { PostComparisonAndList } from "@/components/jobs/PostComparisonAndList";
import { RecruitmentActionControls } from "@/components/jobs/RecruitmentActionControls";
import { SalaryCalculatorWidget } from "@/components/jobs/SalaryCalculatorWidget";
import { EXAM_PATTERNS } from "@/data/examinationIntelligence";
import { getPostsForRecruitment, POST_CUTOFFS } from "@/data/posts";
import {
  ClayButton,
  ClayCard,
  EligibilityBadge,
  RecruitmentStatusBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { EDUCATION_LABELS, evaluateEligibility } from "@/lib/eligibilityEngine";
import { Recruitment } from "@/types/examprofile";

const TABS = [
  "Overview",
  "Posts & Salary",
  "Vacancies",
  "Eligibility",
  "Selection Process",
  "Cutoffs",
  "Important Dates",
  "Documents",
] as const;

type TabKey = (typeof TABS)[number];

export function RecruitmentDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const {
    recruitments,
    organizations,
    examinations,
    profile,
    updateProfile,
    bookmarks,
    toggleBookmark,
    applications,
    upsertApplication,
  } = useExamProfile();

  const [activeTab, setActiveTab] = useState<TabKey>("Overview");
  const [trackedFeedback, setTrackedFeedback] = useState(false);
  const [publishedDrpe, setPublishedDrpe] = useState<DrpeProfileDocument | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/drpe/profiles/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (active && data?.published?.document) {
          setPublishedDrpe(data.published.document as DrpeProfileDocument);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [slug]);

  const recruitment: Recruitment | undefined = useMemo(
    () => recruitments.find((r) => r.slug === slug),
    [recruitments, slug]
  );

  if (!recruitment) {
    return (
      <AppShell title="Recruitment Not Found">
        <ClayCard className="text-center py-12 space-y-4">
          <h2 className="text-xl font-bold text-[#142B50]">Recruitment cycle not found</h2>
          <p className="text-sm text-[#78849A]">
            The requested recruitment slug &ldquo;{slug}&rdquo; could not be located.
          </p>
          <Link href="/jobs">
            <ClayButton variant="primary">Back to Job Discovery</ClayButton>
          </Link>
        </ClayCard>
      </AppShell>
    );
  }

  const org = organizations.find((o) => o.id === recruitment.organizationId);
  const exam = examinations.find((e) => e.id === recruitment.examinationId);
  const isSaved = bookmarks.includes(recruitment.id);
  const existingApp = applications.find((a) => a.recruitmentId === recruitment.id);
  const evalResult = evaluateEligibility(profile, recruitment);
  const primaryRule = recruitment.eligibilityRules[0];

  const handleTrackApplication = () => {
    if (!existingApp) {
      upsertApplication({
        id: `app-${Date.now()}`,
        recruitmentId: recruitment.id,
        status: "INTERESTED",
        applicationNumber: "",
        registrationNumber: "",
        applicationDate: "",
        feePaid: 0,
        notes: "",
        attachedDocIds: [],
        updatedAt: new Date().toISOString(),
      });
    }
    setTrackedFeedback(true);
    setTimeout(() => {
      router.push("/applications");
    }, 500);
  };

  const vacancyChartData = recruitment.vacancies.map((v) => ({
    name: v.postName.length > 18 ? `${v.postName.slice(0, 18)}…` : v.postName,
    UR: v.ur,
    OBC: v.obc,
    EWS: v.ews,
    SC: v.sc,
    ST: v.st,
  }));

  const cutoffYears = Array.from(new Set(recruitment.cutoffs.map((c) => c.year))).sort(
    (a, b) => b - a
  );

  const allowancesEst = recruitment.estimatedGross - recruitment.basicPay;

  return (
    <AppShell title={recruitment.title} subtitle={`${org?.name ?? ""} · ${recruitment.advtNumber}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#78849A] hover:text-[#142B50]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Jobs
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <RecruitmentActionControls recruitment={recruitment} />
          <ClayButton variant="secondary" size="sm" onClick={() => toggleBookmark(recruitment.id)}>
            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-[#7357D9] text-[#7357D9]" : ""}`} />
            {isSaved ? "Saved" : "Save Job"}
          </ClayButton>
          <ClayButton variant="primary" size="sm" onClick={handleTrackApplication}>
            {trackedFeedback ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> Opening Tracker...
              </>
            ) : existingApp ? (
              <>
                <ClipboardPlus className="h-4 w-4" /> View in Tracker
              </>
            ) : (
              <>
                <ClipboardPlus className="h-4 w-4" /> Track Application
              </>
            )}
          </ClayButton>
        </div>
      </div>

      {/* Hero Summary Card */}
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <RecruitmentStatusBadge status={recruitment.status} />
            <EligibilityBadge status={evalResult.overallStatus} />
            <VerificationBadge
              status={publishedDrpe ? "VERIFIED" : recruitment.verificationStatus}
            />
          </div>
          <span className="text-xs font-mono text-[#78849A]">
            Exam: {exam?.shortName} ({recruitment.year})
          </span>
        </div>

        <p className="text-sm text-[#17243A] leading-relaxed">
          {publishedDrpe?.profile.description ?? recruitment.summary}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-xs text-[#78849A] block">
              {publishedDrpe ? "Total Vacancies" : "Total Vacancies (Demo)"}
            </span>
            <span className="text-lg font-bold text-[#142B50]">
              {(
                typeof publishedDrpe?.data?.totalVacancies === "number"
                  ? publishedDrpe.data.totalVacancies
                  : recruitment.totalVacancies
              ).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-xs text-[#78849A] block">Last Date to Apply</span>
            <span className="text-lg font-bold text-[#142B50]">
              {publishedDrpe && typeof publishedDrpe.data?.lastDateToApply === "string"
                ? publishedDrpe.data.lastDateToApply
                : recruitment.applicationEnd}
            </span>
          </div>
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-xs text-[#78849A] block">Pay Matrix Range</span>
            <span className="text-sm font-bold text-[#239B76]">
              {publishedDrpe && typeof publishedDrpe.data?.payMatrixRange === "string"
                ? publishedDrpe.data.payMatrixRange
                : recruitment.payLevel || `₹${recruitment.estimatedInHand.toLocaleString("en-IN")}`}
            </span>
          </div>
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-xs text-[#78849A] block">Exam Schedule</span>
            <span className="text-sm font-bold text-[#142B50]">
              {typeof publishedDrpe?.data?.examSchedule === "string"
                ? publishedDrpe.data.examSchedule
                : typeof publishedDrpe?.data?.tier1Dates === "string"
                ? `Tier-I: ${publishedDrpe.data.tier1Dates}`
                : recruitment.examDateText}
            </span>
          </div>
        </div>
      </ClayCard>

      {publishedDrpe ? (
        <DynamicProfileRenderer document={publishedDrpe} />
      ) : (
        <>
      {/* 8-Tab Navigation */}
      <div
        role="tablist"
        aria-label="Recruitment Details Sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 rounded-[14px] text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                active
                  ? "clay-inset-violet text-[#7357D9]"
                  : "bg-white border border-[#E8EBF3] text-[#78849A] hover:text-[#142B50]"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "Overview" && (
        <ClayCard className="space-y-5">
          <h2 className="text-lg font-bold text-[#142B50]">Recruitment Overview</h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            {[
              ["Conducting Organization", org?.name ?? recruitment.organizationId],
              ["Recruitment Title", recruitment.title],
              ["Advertisement Number", recruitment.advtNumber],
              ["Notification Date", recruitment.notificationDate],
              ["Total Vacancies (Demo)", recruitment.totalVacancies.toLocaleString("en-IN")],
              ["Application Window", `${recruitment.applicationStart} to ${recruitment.applicationEnd}`],
              [
                "Application Fee (Demo)",
                `Gen/OBC/EWS: ₹${recruitment.applicationFeeGen} · SC/ST/PwBD: ₹${recruitment.applicationFeeRes}`,
              ],
              ["Department / Cadre", recruitment.department],
            ].map(([label, val]) => (
              <div
                key={label}
                className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <span className="text-xs text-[#78849A] block">{label}</span>
                <span className="font-semibold text-[#142B50]">{val}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {recruitment.sources.slice(0, 2).map((src) => (
              <a
                key={src.id}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[14px] bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold hover:underline"
              >
                {src.sourceType}: {org?.shortName} Official Site
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </ClayCard>
      )}

      {activeTab === "Vacancies" && (
        <div className="space-y-5">
          <ClayCard className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#142B50]">
                Post-Wise Vacancy Distribution (Demo)
              </h2>
              <VerificationBadge status="ILLUSTRATIVE_DEMO" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vacancyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EBF3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#78849A" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#78849A" }} />
                  <Tooltip />
                  <Bar dataKey="UR" stackId="a" fill="#142B50" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="OBC" stackId="a" fill="#7357D9" />
                  <Bar dataKey="EWS" stackId="a" fill="#239B76" />
                  <Bar dataKey="SC" stackId="a" fill="#E6A23C" />
                  <Bar dataKey="ST" stackId="a" fill="#DB5262" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ClayCard>

          <ClayCard className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                  <th className="pb-3 pr-4">Post Name</th>
                  <th className="pb-3 px-2">Pay Level</th>
                  <th className="pb-3 px-2 text-right">UR</th>
                  <th className="pb-3 px-2 text-right">OBC</th>
                  <th className="pb-3 px-2 text-right">EWS</th>
                  <th className="pb-3 px-2 text-right">SC</th>
                  <th className="pb-3 px-2 text-right">ST</th>
                  <th className="pb-3 px-2 text-right">PwBD</th>
                  <th className="pb-3 pl-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EBF3]">
                {recruitment.vacancies.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3 pr-4 font-semibold text-[#142B50]">{v.postName}</td>
                    <td className="py-3 px-2 text-[#78849A]">{v.payLevel}</td>
                    <td className="py-3 px-2 text-right">{v.ur}</td>
                    <td className="py-3 px-2 text-right">{v.obc}</td>
                    <td className="py-3 px-2 text-right">{v.ews}</td>
                    <td className="py-3 px-2 text-right">{v.sc}</td>
                    <td className="py-3 px-2 text-right">{v.st}</td>
                    <td className="py-3 px-2 text-right">{v.pwbd}</td>
                    <td className="py-3 pl-2 text-right font-bold text-[#7357D9]">{v.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ClayCard>
        </div>
      )}

      {activeTab === "Eligibility" && primaryRule && (
        <div className="space-y-5">
          <ClayCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#142B50]">
                Eligibility Criteria (Rule v{primaryRule.version})
              </h2>
              <Link href="/eligibility">
                <ClayButton variant="secondary" size="sm">
                  <Sparkles className="h-3.5 w-3.5 text-[#7357D9]" /> Open Interactive Calculator
                </ClayButton>
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Age Limit (General)</span>
                <span className="font-bold text-[#142B50]">
                  {primaryRule.minAge} – {primaryRule.maxAge} Years
                </span>
              </div>
              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Age Calculation Date</span>
                <span className="font-bold text-[#142B50]">{primaryRule.ageReferenceDate}</span>
              </div>
              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Minimum Qualification</span>
                <span className="font-bold text-[#142B50]">
                  {EDUCATION_LABELS[primaryRule.requiredEducation]}
                </span>
              </div>
              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Category Relaxation</span>
                <span className="font-semibold text-[#17243A]">
                  OBC +{primaryRule.relaxationObc}y · SC/ST +{primaryRule.relaxationScSt}y · PwBD +
                  {primaryRule.relaxationPwbd}y
                </span>
              </div>
              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Nationality</span>
                <span className="font-semibold text-[#17243A]">
                  {primaryRule.nationalityRequired}
                </span>
              </div>
              <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Qualification Cutoff Date</span>
                <span className="font-semibold text-[#17243A]">
                  {primaryRule.qualificationDeadline}
                </span>
              </div>
            </div>

            {primaryRule.physicalStandards && (
              <div className="p-3.5 rounded-[16px] bg-[#F0ECFF]/60 border border-[#7357D9]/20 text-xs text-[#142B50]">
                <strong>Physical Standards:</strong> {primaryRule.physicalStandards}
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#78849A] uppercase">
                Additional / Post-Specific Conditions
              </p>
              <ul className="list-disc pl-5 text-sm text-[#17243A] space-y-1">
                {primaryRule.customConditions.map((cond, idx) => (
                  <li key={idx}>{cond}</li>
                ))}
              </ul>
            </div>
          </ClayCard>

          <ClayCard className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#142B50]">Your Profile Evaluation</h3>
              <EligibilityBadge status={evalResult.overallStatus} />
            </div>
            <div className="space-y-2">
              {evalResult.items.map((item) => (
                <div
                  key={item.ruleName}
                  className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#142B50]">{item.ruleName}</p>
                    <p className="text-[#78849A]">{item.reason}</p>
                  </div>
                  <EligibilityBadge status={item.status} />
                </div>
              ))}
            </div>
          </ClayCard>

          <PostEligibilityExplorer
            recruitment={recruitment}
            profile={profile}
            onUpdateProfile={updateProfile}
          />
        </div>
      )}

      {activeTab === "Selection Process" && (
        <ClayCard className="space-y-4">
          <h2 className="text-lg font-bold text-[#142B50]">Stage-Wise Selection Process (Demo)</h2>
          <div className="space-y-3">
            {recruitment.stages.map((stage) => (
              <div
                key={stage.id}
                className="p-4 rounded-[18px] bg-[#F8F9FD] border border-[#E8EBF3] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-full bg-[#142B50] text-white text-xs font-bold inline-flex items-center justify-center">
                      {stage.order}
                    </span>
                    <h3 className="text-base font-bold text-[#142B50]">{stage.name}</h3>
                  </div>
                  <p className="text-xs text-[#78849A]">{stage.description}</p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-white border border-[#E8EBF3] font-semibold">
                    {stage.mode}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-[#E8EBF3] font-semibold">
                    {stage.duration}
                  </span>
                  {stage.totalMarks > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-[#F0ECFF] text-[#7357D9] font-semibold">
                      {stage.totalMarks} Marks
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {EXAM_PATTERNS[recruitment.examinationId] && (
            <div className="pt-4 border-t border-[#E8EBF3] space-y-3">
              <h3 className="text-base font-bold text-[#142B50]">
                Detailed Exam Pattern Explorer
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {EXAM_PATTERNS[recruitment.examinationId].map((ep) => (
                  <div
                    key={ep.stageName}
                    className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2 text-xs"
                  >
                    <p className="font-bold text-sm text-[#142B50]">{ep.stageName}</p>
                    <p className="text-[#78849A]">
                      {ep.duration} · {ep.totalMarks} Marks · {ep.negativeMarking}
                    </p>
                    <ul className="space-y-1">
                      {ep.sections.map((sec) => (
                        <li key={sec.subject} className="flex justify-between">
                          <span>{sec.subject}</span>
                          <span className="font-semibold text-[#142B50]">
                            {sec.questions} Q / {sec.marks} M
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] text-[#7357D9]">{ep.yearChangeNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ClayCard>
      )}

      {activeTab === "Posts & Salary" && (
        <div className="space-y-5">
          <PostComparisonAndList recruitment={recruitment} />
          <SalaryCalculatorWidget
            basicPay={recruitment.basicPay}
            payLevel={recruitment.payLevel}
          />
          <ClayCard className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#142B50]">
                Cycle-Level Pay Structure Summary (Illustrative)
              </h2>
              <VerificationBadge status="ILLUSTRATIVE_DEMO" />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Pay Level</span>
                <span className="text-base font-bold text-[#142B50]">{recruitment.payLevel}</span>
              </div>
              <div className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Basic Pay</span>
                <span className="text-base font-bold text-[#142B50]">
                  ₹{recruitment.basicPay.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
                <span className="text-xs text-[#78849A] block">Est. Allowances (DA/HRA/TA)</span>
                <span className="text-base font-bold text-[#142B50]">
                  ₹{allowancesEst.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="p-4 rounded-[16px] bg-[#239B76]/10 border border-[#239B76]/25">
                <span className="text-xs text-[#239B76] block font-semibold">
                  Est. In-Hand (Monthly)
                </span>
                <span className="text-lg font-bold text-[#239B76]">
                  ₹{recruitment.estimatedInHand.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#78849A]">
              Note: Gross salary (~₹{recruitment.estimatedGross.toLocaleString("en-IN")}) and in-hand
              estimates vary by city classification (X/Y/Z HRA), NPS deductions, and current DA
              rates.
            </p>
          </ClayCard>
        </div>
      )}

      {activeTab === "Cutoffs" && (
        <div className="space-y-5">
          <ClayCard className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#142B50]">
                Historical Cutoff Trends (Demo Data)
              </h2>
              <Link href="/intelligence" className="text-xs font-semibold text-[#7357D9] hover:underline">
                Compare in Intelligence →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                    <th className="pb-3">Year</th>
                    <th className="pb-3">Stage</th>
                    <th className="pb-3 text-right">UR</th>
                    <th className="pb-3 text-right">OBC</th>
                    <th className="pb-3 text-right">EWS</th>
                    <th className="pb-3 text-right">SC</th>
                    <th className="pb-3 text-right">ST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBF3]">
                  {cutoffYears.map((yr) => {
                    const row = recruitment.cutoffs.filter((c) => c.year === yr);
                    const getMarks = (cat: string) =>
                      row.find((c) => c.category === cat)?.marks ?? "—";
                    return (
                      <tr key={yr}>
                        <td className="py-3 font-bold text-[#142B50]">{yr}</td>
                        <td className="py-3 text-[#78849A]">
                          {row[0]?.stage} (/{row[0]?.maxMarks})
                        </td>
                        <td className="py-3 text-right font-semibold">{getMarks("UR")}</td>
                        <td className="py-3 text-right font-semibold">{getMarks("OBC")}</td>
                        <td className="py-3 text-right font-semibold">{getMarks("EWS")}</td>
                        <td className="py-3 text-right font-semibold">{getMarks("SC")}</td>
                        <td className="py-3 text-right font-semibold">{getMarks("ST")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ClayCard>

          {(() => {
            const detailedCutoffs = POST_CUTOFFS.filter(
              (c) => c.recruitmentId === recruitment.id
            );
            const recPosts = getPostsForRecruitment(recruitment);
            if (detailedCutoffs.length === 0) return null;
            return (
              <ClayCard className="space-y-4 overflow-x-auto">
                <div>
                  <h3 className="text-base font-bold text-[#142B50]">
                    Stage-Wise vs Post-Allocation Cutoffs
                  </h3>
                  <p className="text-xs text-[#78849A]">
                    Examination-level qualifying cutoffs are kept strictly separate from
                    post-specific final allocation cutoffs.
                  </p>
                </div>
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                      <th className="pb-2">Classification</th>
                      <th className="pb-2">Scope / Post</th>
                      <th className="pb-2">Stage</th>
                      <th className="pb-2">Cat</th>
                      <th className="pb-2 text-right">Cutoff</th>
                      <th className="pb-2 pl-4">Methodology & Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EBF3]">
                    {detailedCutoffs.map((c) => {
                      const postName = c.postId
                        ? recPosts.find((p) => p.id === c.postId)?.postName ?? c.postId
                        : "Exam-Level Qualifying";
                      return (
                        <tr key={c.id}>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#F0ECFF] text-[#7357D9] text-[11px] font-semibold">
                              {c.classification}
                            </span>
                          </td>
                          <td className="py-2.5 font-semibold text-[#142B50]">{postName}</td>
                          <td className="py-2.5 text-[#78849A]">{c.stage}</td>
                          <td className="py-2.5 font-semibold">{c.category}</td>
                          <td className="py-2.5 text-right font-bold">
                            {c.cutoffValue !== null
                              ? `${c.cutoffValue} / ${c.maxMarks}`
                              : "Not Available"}
                          </td>
                          <td className="py-2.5 pl-4 text-xs text-[#78849A]">
                            {c.methodology} · {c.officialSource}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </ClayCard>
            );
          })()}
        </div>
      )}

      {activeTab === "Important Dates" && (
        <ClayCard className="space-y-4">
          <h2 className="text-lg font-bold text-[#142B50]">Important Dates & Schedule</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {recruitment.dates.map((d) => (
              <div
                key={d.id}
                className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#142B50]">{d.label}</p>
                  <p className="text-xs text-[#78849A]">
                    {d.isTentative ? "Tentative Demo Date" : "Scheduled"}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold">
                  {d.date}
                </span>
              </div>
            ))}
          </div>

          {EXAM_PATTERNS[recruitment.examinationId] && (
            <div className="pt-4 border-t border-[#E8EBF3] space-y-3">
              <h3 className="text-base font-bold text-[#142B50]">
                Detailed Exam Pattern Explorer
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {EXAM_PATTERNS[recruitment.examinationId].map((ep) => (
                  <div
                    key={ep.stageName}
                    className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2 text-xs"
                  >
                    <p className="font-bold text-sm text-[#142B50]">{ep.stageName}</p>
                    <p className="text-[#78849A]">
                      {ep.duration} · {ep.totalMarks} Marks · {ep.negativeMarking}
                    </p>
                    <ul className="space-y-1">
                      {ep.sections.map((sec) => (
                        <li key={sec.subject} className="flex justify-between">
                          <span>{sec.subject}</span>
                          <span className="font-semibold text-[#142B50]">
                            {sec.questions} Q / {sec.marks} M
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] text-[#7357D9]">{ep.yearChangeNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ClayCard>
      )}

      {activeTab === "Documents" && (
        <ClayCard className="space-y-4">
          <h2 className="text-lg font-bold text-[#142B50]">
            Official Sources, Syllabus & Papers (Demo Links)
          </h2>
          <div className="space-y-2.5">
            {recruitment.sources.map((src) => (
              <a
                key={src.id}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-3 hover:border-[#7357D9]/40 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 clay-icon-tile bg-[#F0ECFF] text-[#7357D9] flex items-center justify-center shrink-0">
                    <FileText className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#142B50] truncate">{src.title}</p>
                    <p className="text-xs text-[#78849A]">
                      {src.sourceType} · Verified {src.lastVerifiedDate}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <VerificationBadge status={src.status} />
                  <ExternalLink className="h-4 w-4 text-[#78849A]" />
                </div>
              </a>
            ))}
          </div>
        </ClayCard>
      )}
        </>
      )}
    </AppShell>
  );
}
