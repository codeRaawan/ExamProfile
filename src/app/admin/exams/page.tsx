"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Archive, BookOpen, ChevronLeft, ChevronRight, Plus, RotateCcw, Search } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { normalizeSlug } from "@/lib/validators/organisationExamination";
import { RecruitmentCategory, VerificationStatus } from "@/types/examprofile";

interface OrgOption {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  isArchived: boolean;
}

interface ExamRow {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: RecruitmentCategory;
  frequency: string;
  isActive: boolean;
  isArchived: boolean;
  verificationStatus: VerificationStatus;
  updatedAt: string;
  organization: { id: string; name: string; shortName: string; slug: string };
  _count: { recruitments: number };
}

const CATEGORIES: RecruitmentCategory[] = [
  "SSC",
  "UPSC",
  "RAILWAY",
  "BANKING",
  "BPSC",
  "BIHAR_STATE",
  "OTHER_STATE_PSC",
  "DEFENCE",
  "TEACHING",
  "PSU",
];

function AdminExamsContent() {
  const searchParams = useSearchParams();
  const initialOrg = searchParams.get("org") ?? "";
  const initialCreate = searchParams.get("create") === "1";

  const [items, setItems] = useState<ExamRow[]>([]);
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [orgFilter, setOrgFilter] = useState(initialOrg);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"active" | "inactive" | "archived" | "all">("active");
  const [sortBy, setSortBy] = useState<"name" | "organization" | "updatedAt">("name");

  const [showCreate, setShowCreate] = useState(initialCreate);
  const [selectedOrgId, setSelectedOrgId] = useState(initialOrg);
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<RecruitmentCategory>("SSC");
  const [frequency, setFrequency] = useState("Annual");
  const [examUrl, setExamUrl] = useState("");
  const [examMode, setExamMode] = useState("Computer Based Test (CBT)");
  const [languageAvailability, setLanguageAvailability] = useState("English / Hindi");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setPermissionDenied(false);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "12",
        status: statusFilter,
        sortBy,
        ...(search ? { search } : {}),
        ...(orgFilter ? { organizationId: orgFilter } : {}),
        ...(categoryFilter ? { category: categoryFilter } : {}),
      });
      const [examRes, orgRes] = await Promise.all([
        fetch(`/api/admin/examinations?${qs.toString()}`),
        fetch("/api/admin/organisations?pageSize=100&status=active"),
      ]);
      if (examRes.status === 401 || examRes.status === 403) {
        setPermissionDenied(true);
        return;
      }
      const examData = await examRes.json();
      if (!examRes.ok) {
        setError(examData.error ?? "Failed to load examinations.");
        return;
      }
      setItems(examData.items ?? []);
      setTotal(examData.total ?? 0);
      setTotalPages(examData.totalPages ?? 1);

      if (orgRes.ok) {
        const orgData = await orgRes.json();
        setOrgs(orgData.items ?? []);
      }
    } catch {
      setError("Network error while loading examinations.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, sortBy, search, orgFilter, categoryFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    if (!selectedOrgId) {
      setFormError("Please select a valid active organisation first.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/examinations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: selectedOrgId,
          name,
          shortName,
          slug: slug || normalizeSlug(shortName || name),
          category,
          frequency,
          examUrl: examUrl || null,
          examMode: examMode || null,
          languageAvailability: languageAvailability || null,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Failed to create examination.");
        return;
      }
      setSuccessMsg(`Created examination "${data.examination.shortName}".`);
      setShowCreate(false);
      setName("");
      setShortName("");
      setSlug("");
      setSlugTouched(false);
      setDescription("");
      await loadData();
    } catch {
      setFormError("Network error while creating examination.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveToggle = async (exam: ExamRow) => {
    const endpoint = exam.isArchived
      ? `/api/admin/examinations/${exam.id}/reactivate`
      : `/api/admin/examinations/${exam.id}/archive`;
    const res = await fetch(endpoint, { method: "POST" });
    if (res.ok) {
      await loadData();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Failed to update examination status.");
    }
  };

  return (
    <AdminShell
      title="Examination Management"
      subtitle="PostgreSQL-backed examination series scoped to parent organisations"
    >
      {permissionDenied ? (
        <ClayCard className="p-6 text-center space-y-3">
          <p className="text-sm font-bold text-[#142B50]">
            Administrator sign-in with EXAMINATION_READ / EXAMINATION_MANAGE permission is required.
          </p>
          <Link href="/login">
            <ClayButton>Sign In as Admin</ClayButton>
          </Link>
        </ClayCard>
      ) : (
        <div className="space-y-4">
          <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[200px] flex-1 max-w-sm">
                <Search className="h-4 w-4 text-[#78849A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search exam name, slug, or org..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </div>

              <select
                value={orgFilter}
                onChange={(e) => {
                  setOrgFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="">All Organisations</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.shortName} — {o.name}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as typeof statusFilter);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
                <option value="all">All</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="name">Sort: Name</option>
                <option value="organization">Sort: Organisation</option>
                <option value="updatedAt">Sort: Updated</option>
              </select>
            </div>

            <ClayButton type="button" size="sm" onClick={() => setShowCreate((v) => !v)}>
              <Plus className="h-4 w-4" />
              {showCreate ? "Close Form" : "Create Examination"}
            </ClayButton>
          </ClayCard>

          {error && (
            <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs font-semibold text-[#DB5262]">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-[14px] bg-[#239B76]/10 border border-[#239B76]/30 text-xs font-semibold text-[#239B76]">
              {successMsg}
            </div>
          )}

          {showCreate && (
            <ClayCard className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#142B50]">Create New Examination</h2>
                <Link href="/admin/organizations" className="text-xs font-bold text-[#7357D9] hover:underline">
                  + Create Organisation first
                </Link>
              </div>
              {formError && (
                <div className="p-3 rounded-[12px] bg-[#DB5262]/10 text-xs font-semibold text-[#DB5262]">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreate} className="grid md:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1 md:col-span-2">
                  <span className="font-bold text-[#142B50]">1. Select Parent Organisation *</span>
                  <select
                    required
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  >
                    <option value="">-- Choose an active organisation --</option>
                    {orgs.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.shortName} — {o.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Examination Name *</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => {
                      const v = e.target.value;
                      setName(v);
                      if (!slugTouched) setSlug(normalizeSlug(v));
                    }}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Short Name *</span>
                  <input
                    required
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="e.g. SSC CGL"
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Slug *</span>
                  <input
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(normalizeSlug(e.target.value));
                    }}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Category *</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RecruitmentCategory)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Official Examination URL</span>
                  <input
                    type="url"
                    value={examUrl}
                    onChange={(e) => setExamUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Frequency & Mode</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value)}
                      placeholder="Annual"
                      className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                    <input
                      value={examMode}
                      onChange={(e) => setExamMode(e.target.value)}
                      placeholder="CBT"
                      className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </div>
                </label>

                <label className="space-y-1 md:col-span-2">
                  <span className="font-bold text-[#142B50]">Languages</span>
                  <input
                    value={languageAvailability}
                    onChange={(e) => setLanguageAvailability(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 md:col-span-2">
                  <span className="font-bold text-[#142B50]">Description *</span>
                  <textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <div className="md:col-span-2 flex justify-end">
                  <ClayButton type="submit" size="sm" disabled={submitting}>
                    {submitting ? "Saving..." : "Save Examination"}
                  </ClayButton>
                </div>
              </form>
            </ClayCard>
          )}

          <ClayCard className="p-0 overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#78849A]">Loading examinations...</div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <BookOpen className="h-8 w-8 text-[#78849A] mx-auto" />
                <p className="text-sm font-bold text-[#142B50]">No examinations found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#F8F9FD] border-b border-[#E8EBF3] text-[#78849A]">
                    <tr>
                      <th className="py-3 px-4 font-bold">Examination</th>
                      <th className="py-3 px-4 font-bold">Parent Organisation</th>
                      <th className="py-3 px-4 font-bold">Category</th>
                      <th className="py-3 px-4 font-bold">Cycles</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                      <th className="py-3 px-4 font-bold">Verification</th>
                      <th className="py-3 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EBF3]">
                    {items.map((exam) => (
                      <tr key={exam.id} className="hover:bg-[#F8F9FD]/60">
                        <td className="py-3 px-4">
                          <Link href={`/admin/exams/${exam.id}`} className="font-bold text-[#142B50] hover:text-[#7357D9]">
                            {exam.name} ({exam.shortName})
                          </Link>
                          <div className="text-[11px] text-[#78849A]">/{exam.slug}</div>
                        </td>
                        <td className="py-3 px-4">
                          <Link
                            href={`/admin/organizations/${exam.organization.id}`}
                            className="font-semibold text-[#7357D9] hover:underline"
                          >
                            {exam.organization.shortName}
                          </Link>
                        </td>
                        <td className="py-3 px-4">{exam.category}</td>
                        <td className="py-3 px-4 font-bold">{exam._count.recruitments}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              exam.isArchived
                                ? "bg-[#78849A]/15 text-[#78849A]"
                                : exam.isActive
                                  ? "bg-[#239B76]/15 text-[#239B76]"
                                  : "bg-[#E6A23C]/15 text-[#E6A23C]"
                            }`}
                          >
                            {exam.isArchived ? "Archived" : exam.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <VerificationBadge status={exam.verificationStatus} />
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <Link href={`/admin/exams/${exam.id}`}>
                            <ClayButton variant="secondary" size="sm">
                              View / Edit
                            </ClayButton>
                          </Link>
                          <ClayButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleArchiveToggle(exam)}
                          >
                            {exam.isArchived ? (
                              <>
                                <RotateCcw className="h-3.5 w-3.5" /> Reactivate
                              </>
                            ) : (
                              <>
                                <Archive className="h-3.5 w-3.5" /> Archive
                              </>
                            )}
                          </ClayButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ClayCard>

          <div className="flex items-center justify-between text-xs text-[#78849A]">
            <span>
              Showing page {page} of {totalPages} ({total} total)
            </span>
            <div className="flex gap-2">
              <ClayButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </ClayButton>
              <ClayButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </ClayButton>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminExamsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F5FA]" />}>
      <AdminExamsContent />
    </Suspense>
  );
}
