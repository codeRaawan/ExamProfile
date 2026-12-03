"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  ChevronRight,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { RecruitmentActionControls } from "@/components/jobs/RecruitmentActionControls";
import {
  ClayButton,
  ClayCard,
  EligibilityBadge,
  RecruitmentStatusBadge,
  VerificationBadge,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { BrandLogo } from "@/components/branding/BrandLogo";
import { EDUCATION_LABELS, evaluateEligibility } from "@/lib/eligibilityEngine";
import {
  DEFAULT_JOB_FILTERS,
  filterAndSortRecruitments,
  JobFilterState,
} from "@/lib/jobFilters";
import { EducationLevel, RecruitmentCategory, RecruitmentStatus } from "@/types/examprofile";

const CATEGORY_OPTIONS: Array<{ value: RecruitmentCategory; label: string }> = [
  { value: "SSC", label: "SSC" },
  { value: "UPSC", label: "UPSC" },
  { value: "RAILWAY", label: "Railway" },
  { value: "BANKING", label: "Banking" },
  { value: "BPSC", label: "BPSC" },
  { value: "BIHAR_STATE", label: "Bihar State Govt" },
  { value: "OTHER_STATE_PSC", label: "Other State PSCs" },
  { value: "DEFENCE", label: "Defence" },
  { value: "TEACHING", label: "Teaching" },
  { value: "PSU", label: "PSU" },
];

const PAGE_SIZE = 6;

function JobsDiscoveryContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const { recruitments, organizations, examinations, profile, bookmarks, toggleBookmark } =
    useExamProfile();

  const [filters, setFilters] = useState<JobFilterState>({
    ...DEFAULT_JOB_FILTERS,
    search: initialQuery,
  });
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const orgMap = useMemo(
    () => new Map(organizations.map((o) => [o.id, o])),
    [organizations]
  );

  const uniqueStates = useMemo(
    () => Array.from(new Set(recruitments.map((r) => r.state))).sort(),
    [recruitments]
  );

  const filteredJobs = useMemo(
    () => filterAndSortRecruitments(recruitments, filters, organizations, examinations),
    [recruitments, filters, organizations, examinations]
  );

  const paginatedJobs = filteredJobs.slice(0, visibleCount);

  const toggleCategory = (cat: RecruitmentCategory) => {
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
    setVisibleCount(PAGE_SIZE);
  };

  const clearFilters = () => {
    setFilters(DEFAULT_JOB_FILTERS);
    setVisibleCount(PAGE_SIZE);
  };

  const activeChips: Array<{ label: string; onRemove: () => void }> = [];
  if (filters.search) {
    activeChips.push({
      label: `Search: "${filters.search}"`,
      onRemove: () => setFilters((p) => ({ ...p, search: "" })),
    });
  }
  filters.categories.forEach((cat) => {
    activeChips.push({
      label: cat.replace("_", " "),
      onRemove: () => toggleCategory(cat),
    });
  });
  if (filters.organizationId !== "ALL") {
    activeChips.push({
      label: `Org: ${orgMap.get(filters.organizationId)?.shortName ?? filters.organizationId}`,
      onRemove: () => setFilters((p) => ({ ...p, organizationId: "ALL" })),
    });
  }
  if (filters.state !== "ALL") {
    activeChips.push({
      label: `State: ${filters.state}`,
      onRemove: () => setFilters((p) => ({ ...p, state: "ALL" })),
    });
  }
  if (filters.qualification !== "ALL") {
    activeChips.push({
      label: `Qual: ${EDUCATION_LABELS[filters.qualification]}`,
      onRemove: () => setFilters((p) => ({ ...p, qualification: "ALL" })),
    });
  }
  if (filters.status !== "ALL") {
    activeChips.push({
      label: `Status: ${filters.status}`,
      onRemove: () => setFilters((p) => ({ ...p, status: "ALL" })),
    });
  }
  if (filters.deadlineWindowDays !== null) {
    activeChips.push({
      label: `Due within ${filters.deadlineWindowDays}d`,
      onRemove: () => setFilters((p) => ({ ...p, deadlineWindowDays: null })),
    });
  }

  const renderFilterControls = () => (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-semibold text-[#78849A] block mb-1.5">Organization</label>
        <select
          value={filters.organizationId}
          onChange={(e) => setFilters((p) => ({ ...p, organizationId: e.target.value }))}
          className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        >
          <option value="ALL">All Organizations</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.shortName} — {o.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#78849A] block mb-1.5">Examination</label>
        <select
          value={filters.examinationId}
          onChange={(e) => setFilters((p) => ({ ...p, examinationId: e.target.value }))}
          className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        >
          <option value="ALL">All Examinations</option>
          {examinations.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.shortName}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#78849A] block mb-1.5">State / Region</label>
        <select
          value={filters.state}
          onChange={(e) => setFilters((p) => ({ ...p, state: e.target.value }))}
          className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        >
          <option value="ALL">All States & Central</option>
          {uniqueStates.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#78849A] block mb-1.5">Qualification</label>
        <select
          value={filters.qualification}
          onChange={(e) =>
            setFilters((p) => ({ ...p, qualification: e.target.value as EducationLevel | "ALL" }))
          }
          className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        >
          <option value="ALL">Any Qualification</option>
          {Object.entries(EDUCATION_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              Up to {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#78849A] block mb-1.5">
          Recruitment Status
        </label>
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((p) => ({ ...p, status: e.target.value as RecruitmentStatus | "ALL" }))
          }
          className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="CLOSED">Closed</option>
          <option value="RESULT_ANNOUNCED">Result Announced</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#78849A] block mb-1.5">
          Application Deadline
        </label>
        <select
          value={filters.deadlineWindowDays ?? "ALL"}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              deadlineWindowDays: e.target.value === "ALL" ? null : Number(e.target.value),
            }))
          }
          className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        >
          <option value="ALL">Any Deadline</option>
          <option value="14">Closing in 14 days</option>
          <option value="30">Closing in 30 days</option>
          <option value="60">Closing in 60 days</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#78849A] block mb-1.5">
          Minimum Upper Age Limit
        </label>
        <select
          value={filters.maxAgeLimit ?? "ALL"}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              maxAgeLimit: e.target.value === "ALL" ? null : Number(e.target.value),
            }))
          }
          className="w-full px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
        >
          <option value="ALL">Any Age Limit</option>
          <option value="25">25+ years</option>
          <option value="30">30+ years</option>
          <option value="35">35+ years</option>
        </select>
      </div>

      <ClayButton variant="secondary" size="sm" onClick={clearFilters} className="w-full">
        <RotateCcw className="h-3.5 w-3.5" />
        Clear All Filters
      </ClayButton>
    </div>
  );

  return (
    <AppShell
      title="Job Discovery Engine"
      subtitle="Search and filter government recruitment cycles across India"
      showSearch={false}
    >
      {/* Search + Category Pills + Sort */}
      <ClayCard className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#78849A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => {
                setFilters((p) => ({ ...p, search: e.target.value }));
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search by recruitment title, SSC, UPSC, BPSC, RRB, or advt number..."
              className="w-full pl-10 pr-4 py-3 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] focus:border-[#7357D9] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Sort recruitments"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  sortBy: e.target.value as JobFilterState["sortBy"],
                }))
              }
              className="flex-1 min-w-0 px-3.5 py-3 text-sm font-medium bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px]"
            >
              <option value="DEADLINE_ASC">Sort: Closest Deadline</option>
              <option value="VACANCIES_DESC">Sort: Highest Vacancies</option>
              <option value="SALARY_DESC">Sort: Highest Salary</option>
              <option value="LATEST">Sort: Latest Notification</option>
            </select>

            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-[16px] bg-[#F0ECFF] text-[#7357D9] cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((cat) => {
            const active = filters.categories.includes(cat.value);
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => toggleCategory(cat.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "clay-inset-violet text-[#7357D9]"
                    : "bg-[#F3F5FA] text-[#78849A] hover:text-[#142B50]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8EBF3]">
            <span className="text-xs font-semibold text-[#78849A]">Active:</span>
            {activeChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold cursor-pointer"
              >
                {chip.label}
                <X className="h-3 w-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-[#DB5262] hover:underline ml-1 cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}
      </ClayCard>

      {/* Main Grid: Desktop Sidebar Filters + Results */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3">
          <ClayCard className="space-y-4 sticky top-24">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-[#7357D9]" />
              <h2 className="text-base font-bold text-[#142B50]">Filters</h2>
            </div>
            {renderFilterControls()}
          </ClayCard>
        </aside>

        <div className="lg:col-span-9 min-w-0 space-y-4">
          <div className="flex items-center justify-between text-xs sm:text-sm text-[#78849A]">
            <span>
              Showing <strong className="text-[#142B50]">{paginatedJobs.length}</strong> of{" "}
              <strong className="text-[#142B50]">{filteredJobs.length}</strong> demo recruitments
            </span>
          </div>

          {filteredJobs.length === 0 ? (
            <ClayCard className="text-center py-12 space-y-3">
              <p className="text-lg font-bold text-[#142B50]">No matching recruitments found</p>
              <p className="text-sm text-[#78849A]">
                Try removing one or more filters or clearing your search query.
              </p>
              <ClayButton variant="primary" size="sm" onClick={clearFilters}>
                Reset All Filters
              </ClayButton>
            </ClayCard>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                {paginatedJobs.map((rec) => {
                  const org = orgMap.get(rec.organizationId);
                  const evalResult = evaluateEligibility(profile, rec);
                  const isSaved = bookmarks.includes(rec.id);
                  const reqEdu = rec.eligibilityRules[0]?.requiredEducation;

                  return (
                    <ClayCard key={rec.id} className="flex flex-col justify-between gap-4 min-w-0">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <BrandLogo
                              organizationId={org?.id ?? rec.organizationId}
                              organizationShortName={org?.shortName ?? rec.category}
                              organizationName={org?.name}
                              organizationLogoUrl={org?.logoUrl}
                              examinationShortName={rec.title}
                              size="md"
                              showVerifiedBadge
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#78849A] truncate">
                                {org?.name}
                              </p>
                              <p className="text-[11px] font-mono text-[#78849A] truncate">
                                {rec.advtNumber}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleBookmark(rec.id)}
                            aria-label={isSaved ? "Remove bookmark" : "Save recruitment"}
                            className={`h-9 w-9 rounded-[12px] border flex items-center justify-center transition cursor-pointer shrink-0 ${
                              isSaved
                                ? "clay-inset-violet text-[#7357D9]"
                                : "bg-[#F8F9FD] border-[#E8EBF3] text-[#78849A] hover:text-[#142B50]"
                            }`}
                          >
                            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                        </div>

                        <div>
                          <Link
                            href={`/jobs/${rec.slug}`}
                            className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition line-clamp-2"
                          >
                            {rec.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <RecruitmentStatusBadge status={rec.status} />
                            <EligibilityBadge status={evalResult.overallStatus} />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8F9FD] p-3 rounded-[14px] border border-[#E8EBF3]">
                          <div>
                            <span className="text-[#78849A] block">Vacancies (Demo)</span>
                            <span className="font-bold text-[#142B50]">
                              {rec.totalVacancies.toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#78849A] block">Last Date</span>
                            <span className="font-bold text-[#142B50]">{rec.applicationEnd}</span>
                          </div>
                          <div>
                            <span className="text-[#78849A] block">Qualification</span>
                            <span className="font-semibold text-[#17243A]">
                              {reqEdu ? EDUCATION_LABELS[reqEdu].split(" ")[0] : "Graduate"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#78849A] block">In-Hand (Est.)</span>
                            <span className="font-semibold text-[#17243A]">
                              ₹{rec.estimatedInHand.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-[#E8EBF3]">
                        <RecruitmentActionControls recruitment={rec} compact />
                        <div className="flex items-center justify-between">
                          <VerificationBadge status={rec.verificationStatus} />
                          <Link href={`/jobs/${rec.slug}`}>
                            <ClayButton variant="secondary" size="sm">
                              View Details
                              <ChevronRight className="h-3.5 w-3.5" />
                            </ClayButton>
                          </Link>
                        </div>
                      </div>
                    </ClayCard>
                  );
                })}
              </div>

              {visibleCount < filteredJobs.length && (
                <div className="flex justify-center pt-2">
                  <ClayButton
                    variant="secondary"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Load More ({filteredJobs.length - visibleCount} remaining)
                  </ClayButton>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-[#0C1C35]/40 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-sm bg-white h-full p-6 overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#142B50]">Filter Recruitments</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="h-9 w-9 rounded-full bg-[#F3F5FA] flex items-center justify-center cursor-pointer"
                aria-label="Close filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderFilterControls()}
            <ClayButton
              variant="primary"
              className="w-full"
              onClick={() => setMobileFilterOpen(false)}
            >
              Show {filteredJobs.length} Results
            </ClayButton>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function JobsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Job Discovery Engine" subtitle="Loading recruitments...">
          <ClayCard className="p-8 text-center text-sm text-[#78849A]">
            Loading recruitment catalog...
          </ClayCard>
        </AppShell>
      }
    >
      <JobsDiscoveryContent />
    </Suspense>
  );
}
