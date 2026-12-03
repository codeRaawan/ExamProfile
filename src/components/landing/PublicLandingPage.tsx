import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { ExamProfileLogo } from "@/components/ui/ExamProfileLogo";

const PLATFORM_FEATURES = [
  {
    icon: Briefcase,
    title: "Government Job Discovery",
    desc: "Explore central and state recruitment cycles across SSC, UPSC, Railway, Banking, Teaching, and State PSCs.",
  },
  {
    icon: FileText,
    title: "Detailed Recruitment Profiles",
    desc: "Structured multi-tab profiles covering posts, official notifications, exam stages, and custom rules.",
  },
  {
    icon: ShieldCheck,
    title: "Personalised Eligibility Checking",
    desc: "Deterministic age, education, category, typing, and physical checks using your reusable Candidate Profile.",
  },
  {
    icon: Calculator,
    title: "Salary Calculator",
    desc: "Post-aware 7th CPC / pay-level gross and in-hand salary estimator with DA, HRA, and deductions.",
  },
  {
    icon: BarChart3,
    title: "Vacancy and Cutoff Information",
    desc: "Category-wise vacancy tables and clearly labelled historical cutoff records with source provenance.",
  },
  {
    icon: Sparkles,
    title: "Syllabus and Selection Process",
    desc: "Stage-by-stage exam pattern, structured syllabus topics, and qualification requirements.",
  },
  {
    icon: ClipboardCheck,
    title: "Application Tracking",
    desc: "Track application status, important dates, admit cards, and exam confirmations in one workspace.",
  },
  {
    icon: LayoutDashboard,
    title: "Personal Candidate Dashboard",
    desc: "See eligible opportunities, profile completeness, upcoming deadlines, and saved watchlists.",
  },
];

const HOW_IT_WORKS = [
  { step: "1", title: "Create an account", desc: "Register for free with secure HTTP-only session protection." },
  { step: "2", title: "Complete your candidate profile", desc: "Enter personal, category, education, skills, and conditional details once." },
  { step: "3", title: "Discover government recruitment opportunities", desc: "Browse active, upcoming, and historical recruitment cycles." },
  { step: "4", title: "Check your eligibility", desc: "Review transparent rule-by-rule eligibility explanations and missing fields." },
  { step: "5", title: "Track applications and important dates", desc: "Bookmark cycles, log confirmations, and never miss a deadline." },
];

const TRANSPARENCY_TIERS = [
  {
    badge: "VERIFIED OFFICIAL",
    color: "bg-[#239B76]/12 text-[#239B76]",
    title: "Verified Official Information",
    desc: "Cross-checked directly against published government recruitment notifications and official portals.",
  },
  {
    badge: "HISTORICAL",
    color: "bg-[#7357D9]/12 text-[#7357D9]",
    title: "Historical Information",
    desc: "Previous-cycle cutoffs and patterns preserved for reference and never misrepresented as current-year rules.",
  },
  {
    badge: "PENDING VERIFICATION",
    color: "bg-[#E6A23C]/15 text-[#b57918]",
    title: "Pending Verification",
    desc: "Fields awaiting official PDF confirmation or administrator review are explicitly flagged.",
  },
  {
    badge: "DEMO / ILLUSTRATIVE",
    color: "bg-[#DB5262]/12 text-[#DB5262]",
    title: "DEMO / Illustrative Information",
    desc: "Sample seed records used for demonstration are clearly labelled DEMO and never presented as official notices.",
  },
];

export function PublicLandingPage() {
  return (
    <div className="min-h-screen bg-[#EAEEF9] text-[#17243A] flex flex-col overflow-x-hidden">
      {/* Top Public Header */}
      <header className="sticky top-0 z-20 bg-[#EAEEF9]/90 backdrop-blur-md border-b border-[#E8EBF3]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" aria-label="ExamProfile Home" className="shrink-0">
            <ExamProfileLogo size="sm" className="hidden min-[380px]:inline-flex" />
            <ExamProfileLogo size="sm" showText={false} className="min-[380px]:hidden" />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#78849A]">
            <Link href="/jobs" className="hover:text-[#142B50]">Explore Jobs</Link>
            <Link href="/eligibility" className="hover:text-[#142B50]">Eligibility</Link>
            <Link href="/calendar" className="hover:text-[#142B50]">Exam Calendar</Link>
            <Link href="/about" className="hover:text-[#142B50]">About</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <ClayButton variant="secondary" size="sm" className="min-h-[40px]">
                Login
              </ClayButton>
            </Link>
            <Link href="/register">
              <ClayButton variant="primary" size="sm" className="min-h-[40px] whitespace-nowrap">
                <span className="hidden sm:inline">Create Free Account</span>
                <span className="sm:hidden">Sign Up</span>
              </ClayButton>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 min-w-0 space-y-5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8EBF3] text-xs font-bold text-[#7357D9]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Indian Government Jobs Intelligence Platform
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#142B50] leading-[1.15]">
                One Candidate Profile.{" "}
                <span className="text-[#7357D9]">Every Government Opportunity.</span>
              </h1>
              <p className="text-base sm:text-lg text-[#78849A] leading-relaxed">
                Build your reusable Candidate Master Profile once, check deterministic eligibility
                against verified recruitment rules, estimate post-wise salary, and track official
                timelines across SSC, UPSC, Railway, Banking, and State PSC exams.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/register">
                  <ClayButton variant="primary" size="lg">
                    Create Free Account <ArrowRight className="h-4 w-4" />
                  </ClayButton>
                </Link>
                <Link href="/login">
                  <ClayButton variant="secondary" size="lg">
                    Login
                  </ClayButton>
                </Link>
                <Link href="/jobs" className="text-sm font-bold text-[#7357D9] hover:underline px-2">
                  Browse Public Catalog →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <ClayCard className="p-5 sm:p-6 bg-white space-y-4">
                <div className="flex items-center justify-between border-b border-[#E8EBF3] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#78849A]">
                      Platform Preview
                    </p>
                    <p className="text-base font-extrabold text-[#142B50]">
                      Deterministic Eligibility &amp; Profile Workspace
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#239B76]/12 text-[#239B76]">
                    Rule-Based
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 items-center">
                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#239B76] shrink-0" />
                      <span className="font-semibold text-[#142B50]">Exact Age Cut-Off Evaluation</span>
                    </div>
                    <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#239B76] shrink-0" />
                      <span className="font-semibold text-[#142B50]">Education &amp; Subject Matching</span>
                    </div>
                    <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#239B76] shrink-0" />
                      <span className="font-semibold text-[#142B50]">Central vs State Reservation</span>
                    </div>
                    <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#239B76] shrink-0" />
                      <span className="font-semibold text-[#142B50]">Typing &amp; Physical Standards</span>
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <Image
                      src="/hero-chibi.gif"
                      alt="ExamProfile Candidate Intelligence Mascot"
                      width={240}
                      height={240}
                      unoptimized
                      priority
                      className="rounded-[20px] object-contain"
                    />
                  </div>
                </div>
              </ClayCard>
            </div>
          </div>
        </section>

        {/* Platform Features */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 bg-white/55 border-y border-[#E8EBF3]">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#142B50]">
                Everything Aspirants Need in One Structured Platform
              </h2>
              <p className="text-sm text-[#78849A]">
                Built around verifiable PostgreSQL recruitment records and deterministic eligibility logic.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <ClayCard key={feat.title} className="p-5 space-y-2.5 bg-white">
                    <div className="h-9 w-9 rounded-[12px] bg-[#F0ECFF] text-[#7357D9] flex items-center justify-center">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#142B50]">{feat.title}</h3>
                    <p className="text-xs text-[#78849A] leading-relaxed">{feat.desc}</p>
                  </ClayCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#142B50]">
              How ExamProfile Works
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {HOW_IT_WORKS.map((item) => (
                <ClayCard key={item.step} className="p-4 bg-white space-y-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#7357D9] text-white text-xs font-extrabold">
                    {item.step}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#142B50]">{item.title}</h3>
                  <p className="text-xs text-[#78849A] leading-relaxed">{item.desc}</p>
                </ClayCard>
              ))}
            </div>
          </div>
        </section>

        {/* Trust & Data Transparency */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 bg-white/55 border-t border-[#E8EBF3]">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#142B50]">
                Trust &amp; Data Transparency
              </h2>
              <p className="text-sm text-[#78849A]">
                Every recruitment field carries explicit provenance so you always know what is
                officially verified versus historical, pending, or illustrative.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {TRANSPARENCY_TIERS.map((tier) => (
                <ClayCard key={tier.badge} className="p-5 bg-white space-y-2.5">
                  <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold ${tier.color}`}>
                    {tier.badge}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#142B50]">{tier.title}</h3>
                  <p className="text-xs text-[#78849A] leading-relaxed">{tier.desc}</p>
                </ClayCard>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E8EBF3] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#78849A]">
          <div className="space-y-1">
            <ExamProfileLogo size="sm" />
            <p>Indian Government Recruitment Intelligence Platform.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <Link href="/about" className="hover:text-[#142B50]">About</Link>
            <Link href="/contact" className="hover:text-[#142B50]">Contact</Link>
            <Link href="/settings/privacy" className="hover:text-[#142B50]">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#142B50]">Terms and Conditions</Link>
            <Link href="/login" className="text-[#7357D9] hover:underline">Login</Link>
            <Link href="/register" className="text-[#7357D9] hover:underline">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
