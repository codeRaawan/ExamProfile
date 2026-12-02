"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Edit3, ExternalLink, Plus, Search } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, RecruitmentStatusBadge, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { normalizeSlug } from "@/lib/validators/organisationExamination";
import { RecruitmentStatus, VerificationStatus } from "@/types/examprofile";

interface RecruitmentRow {
  id: string;
  title: string;
  slug: string;
  year: number;
  advtNumber: string;
  status: RecruitmentStatus;
  verificationStatus: VerificationStatus;
  updatedAt: string;
  examination: {
    id: string;
    shortName: string;
    organization: { id: string; shortName: string };
  };
  profileConfig: {
    id: string;
    workflowStatus: string;
  } | null;
}

interface OrgOption {
  id: string;
  shortName: string;
  name: string;
}

interface ExamOption {
  id: string;
  shortName: string;
  organizationId: string;
}

function AdminRecruitmentsContent() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<RecruitmentRow[]>([]);
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [search, setSearch] = useState("");
  const [orgFilter, setOrgFilter] = useState(searchParams.get("org") ?? "");
  const [examFilter, setExamFilter] = useState(searchParams.get("exam") ?? "");
  const [yearFilter, setYearFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [newExamId, setNewExamId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newYear, setNewYear] = useState(2026);
  const [newAdvt, setNewAdvt] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams({
      ...(search ? { search } : {}),
      ...(orgFilter ? { organizationId: orgFilter } : {}),
      ...(examFilter ? { examinationId: examFilter } : {}),
      ...(yearFilter ? { year: yearFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    });

    const [recRes, orgRes, examRes] = await Promise.all([
      fetch(`/api/admin/recruitments?${qs.toString()}`),
      fetch("/api/admin/organisations?pageSize=100&status=active"),
      fetch("/api/admin/examinations?pageSize=100&status=active"),
    ]);

    if (recRes.status === 401 || recRes.status === 403) {
      setPermissionDenied(true);
      setLoading(false);
      return;
    }

    const recData = await recRes.json();
    if (!recRes.ok) {
      setError(recData.error ?? "Failed to load recruitments.");
    } else {
      setItems(recData.items ?? []);
    }

    if (orgRes.ok) setOrgs((await orgRes.json()).items ?? []);
    if (examRes.ok) {
      const exItems: ExamOption[] = (await examRes.json()).items ?? [];
      setExams(exItems);
      if (!newExamId && exItems[0]) setNewExamId(exItems[0].id);
    }
    setLoading(false);
  }, [search, orgFilter, examFilter, yearFilter, statusFilter, newExamId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/recruitments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examinationId: newExamId,
          title: newTitle,
          slug: newSlug || normalizeSlug(newTitle),
          year: newYear,
          advtNumber: newAdvt,
          summary: newSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create recruitment cycle.");
        return;
      }
      setFormMsg(`Created "${data.recruitment.title}".`);
      setShowCreate(false);
      setNewTitle("");
      setNewSlug("");
      setNewAdvt("");
      setNewSummary("");
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      title="Recruitment Management"
      subtitle="PostgreSQL recruitment cycles — open any cycle directly in Recruitment Studio"
    >
      {permissionDenied ? (
        <ClayCard className="p-6 text-center space-y-3">
          <p className="text-sm font-bold text-[#142B50]">Administrator sign-in required.</p>
          <Link href="/login">
            <ClayButton>Sign In</ClayButton>
          </Link>
        </ClayCard>
      ) : (
        <div className="space-y-4">
          <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="h-4 w-4 text-[#78849A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, slug, advt..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </div>

              <select
                value={orgFilter}
                onChange={(e) => setOrgFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="">All Organisations</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.shortName}
                  </option>
                ))}
              </select>

              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="">All Examinations</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.shortName}
                  </option>
                ))}
              </select>

              <input
                type="number"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                placeholder="Year"
                className="w-24 px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="UPCOMING">Upcoming</option>
                <option value="CLOSED">Closed</option>
                <option value="RESULT_ANNOUNCED">Result Announced</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <ClayButton type="button" size="sm" onClick={() => setShowCreate((v) => !v)}>
              <Plus className="h-4 w-4" />
              {showCreate ? "Close" : "Create Recruitment"}
            </ClayButton>
          </ClayCard>

          {error && <div className="p-3 rounded-[14px] bg-[#DB5262]/10 text-xs font-semibold text-[#DB5262]">{error}</div>}
          {formMsg && <div className="p-3 rounded-[14px] bg-[#239B76]/10 text-xs font-semibold text-[#239B76]">{formMsg}</div>}

          {showCreate && (
            <ClayCard className="p-5 space-y-3">
              <h2 className="text-base font-extrabold text-[#142B50]">Create Recruitment Cycle</h2>
              <form onSubmit={handleCreate} className="grid md:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Examination *</span>
                  <select
                    required
                    value={newExamId}
                    onChange={(e) => setNewExamId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  >
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.shortName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Recruitment Title *</span>
                  <input
                    required
                    value={newTitle}
                    onChange={(e) => {
                      setNewTitle(e.target.value);
                      setNewSlug(normalizeSlug(e.target.value));
                    }}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#142B50]">Slug *</span>
                  <input
                    required
                    value={newSlug}
                    onChange={(e) => setNewSlug(normalizeSlug(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Year *</span>
                    <input
                      type="number"
                      required
                      value={newYear}
                      onChange={(e) => setNewYear(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Advt. Number *</span>
                    <input
                      required
                      value={newAdvt}
                      onChange={(e) => setNewAdvt(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                </div>

                <label className="space-y-1 md:col-span-2">
                  <span className="font-bold text-[#142B50]">Summary *</span>
                  <textarea
                    required
                    rows={2}
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <div className="md:col-span-2 flex justify-end">
                  <ClayButton type="submit" size="sm" disabled={submitting}>
                    {submitting ? "Creating..." : "Create Cycle"}
                  </ClayButton>
                </div>
              </form>
            </ClayCard>
          )}

          <ClayCard className="p-0 overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#78849A]">Loading recruitment cycles...</div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#78849A]">No recruitment cycles found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#F8F9FD] border-b border-[#E8EBF3] text-[#78849A]">
                    <tr>
                      <th className="py-3 px-4 font-bold">Recruitment</th>
                      <th className="py-3 px-4 font-bold">Org / Exam</th>
                      <th className="py-3 px-4 font-bold">Year</th>
                      <th className="py-3 px-4 font-bold">Profile Status</th>
                      <th className="py-3 px-4 font-bold">Verification</th>
                      <th className="py-3 px-4 font-bold">Updated</th>
                      <th className="py-3 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EBF3]">
                    {items.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#F8F9FD]/60">
                        <td className="py-3 px-4">
                          <p className="font-bold text-[#142B50]">{rec.title}</p>
                          <p className="text-[11px] text-[#78849A]">{rec.advtNumber}</p>
                        </td>
                        <td className="py-3 px-4">
                          {rec.examination.organization.shortName} · {rec.examination.shortName}
                        </td>
                        <td className="py-3 px-4 font-bold">{rec.year}</td>
                        <td className="py-3 px-4 space-y-1">
                          <RecruitmentStatusBadge status={rec.status} />
                          <span className="block text-[10px] text-[#78849A]">
                            DRPE: {rec.profileConfig?.workflowStatus ?? "LEGACY"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <VerificationBadge status={rec.verificationStatus} />
                        </td>
                        <td className="py-3 px-4 text-[#78849A]">
                          {new Date(rec.updatedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <Link href={`/admin/studio?cycle=${encodeURIComponent(rec.id)}`}>
                            <ClayButton size="sm">
                              <Edit3 className="h-3.5 w-3.5" /> Edit Profile
                            </ClayButton>
                          </Link>
                          <Link href={`/jobs/${rec.slug}`}>
                            <ClayButton variant="secondary" size="sm">
                              <ExternalLink className="h-3.5 w-3.5" /> View Public
                            </ClayButton>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ClayCard>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminRecruitmentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-[#78849A]">Loading Recruitments...</div>}>
      <AdminRecruitmentsContent />
    </Suspense>
  );
}
