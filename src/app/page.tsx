"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Calendar,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ClayButton, ClayCard, DemoDataNotice, EligibilityBadge } from "@/components/ui/ClayPrimitives";
import { ExamProfileLogo } from "@/components/ui/ExamProfileLogo";
import { useExamProfile } from "@/context/ExamProfileContext";
import { evaluateEligibility } from "@/lib/eligibilityEngine";

const CATEGORIES = [
  { name: "SSC", desc: "CGL, CHSL, MTS, GD", count: "4 Cycles" },
  { name: "UPSC", desc: "CSE, CDS, EPFO", count: "4 Cycles" },
  { name: "BPSC", desc: "CCE, TRE Teacher", count: "2 Cycles" },
  { name: "Railway", desc: "RRB NTPC, ALP, JE", count: "3 Cycles" },
  { name: "Banking", desc: "IBPS PO/Clerk, SBI", count: "4 Cycles" },
  { name: "Bihar Govt", desc: "BSSC CGL, Inter, CSBC", count: "3 Cycles" },
  { name: "State PSCs", desc: "UPPSC PCS & Allied", count: "1 Cycle" },
  { name: "Teaching & PSU", desc: "KVS, NTPC ET", count: "2 Cycles" },
];

export default function LandingPage() {
  const { recruitments, profile } = useExamProfile();
  const [previewTab, setPreviewTab] = useState<"matches" | "deadlines" | "cutoffs">("matches");

  const sampleRecs = recruitments.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#EDF1F9] text-[#17243A]">
      {/* Floating Clay Header */}
      <header className="sticky top-3 z-30 mx-3 sm:mx-6 lg:mx-8">
        <div className="max-w-7xl mx-auto clay-card px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/">
            <ExamProfileLogo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#78849A]">
            <Link href="/jobs" className="hover:text-[#142B50] transition">
              Jobs
            </Link>
            <Link href="/eligibility" className="hover:text-[#142B50] transition">
              Eligibility
            </Link>
            <Link href="/intelligence" className="hover:text-[#142B50] transition">
              Cutoffs & Trends
            </Link>
            <Link href="/calendar" className="hover:text-[#142B50] transition">
              Calendar
            </Link>
            <Link href="/dashboard" className="hover:text-[#142B50] transition">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link href="/dashboard">
              <ClayButton variant="secondary" size="sm">
                Open App
              </ClayButton>
            </Link>
            <Link href="/jobs" className="hidden sm:inline-flex">
              <ClayButton variant="primary" size="sm">
                Explore Jobs
              </ClayButton>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + Interactive Preview */}
      <section className="pt-10 pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold border border-[#7357D9]/20">
              <Sparkles className="h-3.5 w-3.5" />
              One profile. Every opportunity. Complete recruitment intelligence.
            </span>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#142B50] leading-[1.12]">
              Your Government Career, In One Place.
            </h1>

            <p className="text-base sm:text-lg text-[#78849A] leading-relaxed max-w-xl">
              Discover SSC, UPSC, BPSC, Railway, Banking, and State Govt recruitments, run
              deterministic age and qualification eligibility checks, track applications, and analyze
              historical cutoffs in one clean workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link href="/jobs">
                <ClayButton variant="primary" size="lg">
                  Explore Government Jobs
                  <ArrowRight className="h-4 w-4" />
                </ClayButton>
              </Link>
              <Link href="/eligibility">
                <ClayButton variant="secondary" size="lg">
                  Check My Eligibility
                </ClayButton>
              </Link>
            </div>

            <DemoDataNotice compact />
          </div>

          {/* Hero Mascot Animation */}
          <div className="lg:col-span-6 flex justify-center">
            <ClayCard className="p-4 sm:p-6 max-w-md w-full flex items-center justify-center bg-white">
              <Image
                src="/hero-chibi.gif"
                alt="ExamProfile Chibi Graduate Thumbs-Up Animation"
                width={480}
                height={480}
                unoptimized
                priority
                className="w-full h-auto rounded-[24px] object-contain"
              />
            </ClayCard>
          </div>
        </div>
      </section>

      {/* Interactive Dashboard Preview */}
      <section className="pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <ClayCard className="p-5 sm:p-6 bg-white/95">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E8EBF3]">
                <div>
                  <p className="text-xs font-semibold text-[#78849A] uppercase tracking-wider">
                    Live Interactive Preview
                  </p>
                  <p className="text-base font-bold text-[#142B50]">
                    {profile.fullName} · {profile.category} ({profile.domicileState})
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  className="text-xs font-semibold text-[#7357D9] hover:underline"
                >
                  Open Full Dashboard →
                </Link>
              </div>

              <div className="flex gap-2 my-4 bg-[#F3F5FA] p-1.5 rounded-[16px]">
                {(
                  [
                    ["matches", "Eligibility Matches"],
                    ["deadlines", "Deadlines"],
                    ["cutoffs", "Cutoff Snapshot"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreviewTab(key)}
                    className={`flex-1 py-2 px-3 rounded-[12px] text-xs font-semibold transition cursor-pointer ${
                      previewTab === key
                        ? "clay-inset-violet text-[#7357D9]"
                        : "text-[#78849A] hover:text-[#142B50]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {previewTab === "matches" && (
                <div className="space-y-3">
                  {sampleRecs.map((rec) => {
                    const evalRes = evaluateEligibility(profile, rec);
                    return (
                      <Link
                        key={rec.id}
                        href={`/jobs/${rec.slug}`}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] hover:border-[#7357D9]/40 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#142B50] truncate">{rec.title}</p>
                          <p className="text-xs text-[#78849A]">
                            {rec.totalVacancies.toLocaleString("en-IN")} demo vacancies · Ends{" "}
                            {rec.applicationEnd}
                          </p>
                        </div>
                        <EligibilityBadge status={evalRes.overallStatus} />
                      </Link>
                    );
                  })}
                </div>
              )}

              {previewTab === "deadlines" && (
                <div className="space-y-3">
                  {recruitments
                    .filter((r) => r.status === "ACTIVE")
                    .slice(0, 3)
                    .map((rec) => (
                      <Link
                        key={rec.id}
                        href={`/jobs/${rec.slug}`}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#142B50]">{rec.title}</p>
                          <p className="text-xs text-[#78849A]">{rec.department}</p>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#E6A23C]/15 text-[#b57918] text-xs font-semibold">
                          Due {rec.applicationEnd}
                        </span>
                      </Link>
                    ))}
                </div>
              )}

              {previewTab === "cutoffs" && (
                <div className="space-y-2.5">
                  {sampleRecs.map((rec) => {
                    const latestUr = rec.cutoffs.find(
                      (c) => c.category === "UR" && c.year === rec.year - 1
                    );
                    return (
                      <div
                        key={rec.id}
                        className="flex items-center justify-between p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#142B50]">{rec.title}</p>
                          <p className="text-xs text-[#78849A]">
                            {latestUr?.stage ?? "Prelims"} · Demo Trend ({rec.year - 1})
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[#7357D9]">
                          {latestUr ? `${latestUr.marks} / ${latestUr.maxMarks}` : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </ClayCard>
        </div>
      </section>

      {/* Features Overview */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#142B50]">
              Built for Serious Aspirants
            </h2>
            <p className="text-sm sm:text-base text-[#78849A] mt-2">
              Every module works together from a single aspirant profile.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Briefcase,
                title: "Unified Job Discovery",
                desc: "Filter across SSC, UPSC, BPSC, Railway, Banking, and State Govt cycles by qualification, age, state, and pay level.",
              },
              {
                icon: Sparkles,
                title: "Deterministic Eligibility Engine",
                desc: "Exact age calculation on reference dates, OBC/SC/ST/PwBD relaxations, and transparent rule-by-rule explanations.",
              },
              {
                icon: ClipboardCheck,
                title: "Application Tracker",
                desc: "Track registration numbers, fees paid, statuses from Interested to Selected, and personal exam notes.",
              },
              {
                icon: Calendar,
                title: "Recruitment Calendar",
                desc: "Month and week views for application deadlines, admit cards, exam windows, and result declarations.",
              },
              {
                icon: BarChart3,
                title: "Cutoff & Vacancy Intelligence",
                desc: "Compare multi-year category cutoffs and historical vacancy trends with interactive Recharts visualizations.",
              },
              {
                icon: FileText,
                title: "Document Vault Prototype",
                desc: "Organize certificate metadata, expiry reminders for OBC-NCL/EWS, and quick readiness checks.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <ClayCard key={feat.title} className="space-y-3">
                  <div className="h-11 w-11 clay-icon-tile bg-[#F0ECFF] text-[#7357D9] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#142B50]">{feat.title}</h3>
                  <p className="text-sm text-[#78849A] leading-relaxed">{feat.desc}</p>
                </ClayCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Categories */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 bg-[#F3F5FA]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-[#142B50]">Supported Recruitment Categories</h2>
              <p className="text-sm text-[#78849A] mt-1">
                22 structured demonstration cycles across central and state agencies.
              </p>
            </div>
            <Link href="/jobs" className="text-sm font-semibold text-[#7357D9] hover:underline">
              Browse All Recruitments →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CATEGORIES.map((cat) => (
              <Link key={cat.name} href="/jobs">
                <ClayCard className="p-4 hover:border-[#7357D9]/40 transition h-full">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[#142B50]">{cat.name}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F0ECFF] text-[#7357D9]">
                      {cat.count}
                    </span>
                  </div>
                  <p className="text-xs text-[#78849A]">{cat.desc}</p>
                </ClayCard>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold text-[#142B50] mb-8">How ExamProfile Works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Build Your Profile Once",
                desc: "Add your date of birth, category, domicile, and highest qualification.",
              },
              {
                step: "02",
                title: "Verify Eligibility Instantly",
                desc: "Our deterministic rules engine checks every recruitment against official-style criteria.",
              },
              {
                step: "03",
                title: "Track Until Selection",
                desc: "Save deadlines to your calendar, log application IDs, and monitor cutoffs.",
              },
            ].map((item) => (
              <ClayCard key={item.step} soft className="space-y-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#142B50] text-white text-xs font-bold">
                  {item.step}
                </span>
                <h3 className="text-base font-bold text-[#142B50]">{item.title}</h3>
                <p className="text-sm text-[#78849A]">{item.desc}</p>
              </ClayCard>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E8EBF3] bg-[#F3F5FA] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78849A]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#7357D9]" />
            <span>
              <strong className="text-[#142B50]">ExamProfile</strong> · Interactive Full-Stack
              Prototype (Demo Data Only — Not an Official Government Portal)
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-[#142B50]">
              Dashboard
            </Link>
            <Link href="/jobs" className="hover:text-[#142B50]">
              Jobs
            </Link>
            <Link href="/admin" className="hover:text-[#142B50]">
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
