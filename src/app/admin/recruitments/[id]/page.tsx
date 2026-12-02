"use client";

import React, { Suspense, use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  FileWarning,
  Layers,
  Plus,
  Save,
  ShieldCheck,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { VerificationStatus } from "@/types/examprofile";

interface WorkspacePayload {
  recruitment: {
    id: string;
    slug: string;
    title: string;
    year: number;
    advtNumber: string;
    department: string;
    state: string;
    status: string;
    totalVacancies: number;
    payLevel: string;
    basicPay: number;
    estimatedGross: number;
    estimatedInHand: number;
    applicationFeeGen: number;
    applicationFeeRes: number;
    examDateText: string;
    summary: string;
    verificationStatus: VerificationStatus;
    examination: { name: string; organization: { shortName: string } };
    posts: Array<{
      id: string;
      slug: string;
      postName: string;
      department: string;
      ministry: string;
      postingLocations: string;
      responsibilities: string;
      promotionHierarchy: string[];
      salary: {
        payLevel: string;
        basicPay: number;
        grossSalaryEstimate: number;
        inHandSalaryEstimate: number;
        verificationStatus: VerificationStatus;
      } | null;
      vacancy: { total: number | null; verificationStatus: VerificationStatus } | null;
      eligibility: {
        minAge: number;
        maxAge: number;
        qualification: string;
        requiredEducation: string;
        physicalStandards: string | null;
        verificationStatus: VerificationStatus;
      } | null;
    }>;
    dates: Array<{ id: string; label: string; eventType: string; date: string; isTentative: boolean }>;
    stages: Array<{ id: string; order: number; name: string; mode: string; duration: string; totalMarks: number }>;
    sources: Array<{ id: string; title: string; url: string; classification: string; status: VerificationStatus }>;
    syllabi: Array<{ id: string; version: string; title: string; verificationStatus: VerificationStatus; subjects: Array<{ id: string; name: string; topics: Array<{ id: string; unit: string; topic: string }> }> }>;
  };
  backlogItems: Array<{
    id: string;
    informationCategory: string;
    reason: string;
    status: string;
    officialSourceUrl: string | null;
  }>;
  provenance: Array<{
    id: string;
    entityType: string;
    entityId: string;
    fieldIdentifier: string;
    currentValue: string;
    supersededValue: string | null;
    verificationStatus: string;
    isConflict: boolean;
    source: { title: string; url: string };
  }>;
}

function AdminRecruitmentEditorInner({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<WorkspacePayload | null>(null);
  const [tab, setTab] = useState<"overview" | "posts" | "stages" | "syllabus" | "provenance" | "backlog">("overview");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Overview form state
  const [title, setTitle] = useState("");
  const [advtNumber, setAdvtNumber] = useState("");
  const [totalVacancies, setTotalVacancies] = useState(0);
  const [examDateText, setExamDateText] = useState("");
  const [summary, setSummary] = useState("");

  // New Post form state
  const [newPostName, setNewPostName] = useState("");
  const [newPostSlug, setNewPostSlug] = useState("");
  const [newPostDept, setNewPostDept] = useState("");
  const [newPostPayLevel, setNewPostPayLevel] = useState("Level 7 (₹44,900 – ₹1,42,400)");
  const [newPostBasic, setNewPostBasic] = useState(44900);
  const [newPostQual, setNewPostQual] = useState("Bachelor's Degree from Recognized University");

  // New Date form state
  const [newDateLabel, setNewDateLabel] = useState("");
  const [newDateValue, setNewDateValue] = useState("2026-12-31");

  const hydrateForm = useCallback((ws: WorkspacePayload) => {
    setTitle(ws.recruitment.title);
    setAdvtNumber(ws.recruitment.advtNumber);
    setTotalVacancies(ws.recruitment.totalVacancies);
    setExamDateText(ws.recruitment.examDateText);
    setSummary(ws.recruitment.summary);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const res = await fetch(`/api/admin/recruitments/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error((await res.json())?.error ?? "Failed to load workspace");
    const ws = (await res.json()) as WorkspacePayload;
    setData(ws);
    hydrateForm(ws);
  }, [id, hydrateForm]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/recruitments/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json())?.error ?? "Failed to load recruitment");
        return res.json();
      })
      .then((ws: WorkspacePayload) => {
        if (cancelled) return;
        setData(ws);
        hydrateForm(ws);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, hydrateForm]);

  const handleSaveOverview = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const res = await fetch(`/api/admin/recruitments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, advtNumber, totalVacancies: Number(totalVacancies), examDateText, summary }),
    });
    if (res.ok) {
      await refreshWorkspace();
      setMessage("Saved recruitment overview to PostgreSQL.");
    } else {
      setError((await res.json())?.error ?? "Failed to save overview");
    }
  };

  const handleAddPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostName.trim() || !newPostSlug.trim()) return;
    const res = await fetch(`/api/admin/recruitments/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_post",
        slug: newPostSlug.trim().toLowerCase(),
        postName: newPostName.trim(),
        department: newPostDept.trim() || data?.recruitment.department || "Department",
        ministry: data?.recruitment.examination.organization.shortName ?? "Government",
        postingLocations: data?.recruitment.state ?? "All India",
        responsibilities: `${newPostName.trim()} official duties`,
        promotionHierarchy: [newPostPayLevel],
        salary: {
          payLevel: newPostPayLevel,
          basicPay: Number(newPostBasic),
          grossSalaryEstimate: Math.round(Number(newPostBasic) * 1.75),
          inHandSalaryEstimate: Math.round(Number(newPostBasic) * 1.5),
          verificationStatus: "UNVERIFIED",
        },
        vacancy: { total: null, verificationStatus: "UNVERIFIED" },
        eligibility: {
          minAge: 18,
          maxAge: 30,
          qualification: newPostQual,
          requiredEducation: "GRADUATE",
          verificationStatus: "UNVERIFIED",
        },
      }),
    });
    if (res.ok) {
      setNewPostName("");
      setNewPostSlug("");
      setNewPostDept("");
      await refreshWorkspace();
      setMessage("Saved post to PostgreSQL.");
    } else {
      setError((await res.json())?.error ?? "Failed to add post");
    }
  };

  const handleAddDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDateLabel.trim()) return;
    const res = await fetch(`/api/admin/recruitments/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_date",
        label: newDateLabel.trim(),
        eventType: "EXAM",
        date: newDateValue,
        isTentative: false,
      }),
    });
    if (res.ok) {
      setNewDateLabel("");
      await refreshWorkspace();
      setMessage("Saved date milestone to PostgreSQL.");
    }
  };

  if (loading) {
    return (
      <AdminShell title="Recruitment Studio Editor">
        <ClayCard className="p-8 text-center text-sm text-[#78849A]">
          Loading PostgreSQL recruitment workspace...
        </ClayCard>
      </AdminShell>
    );
  }

  if (!data) {
    return (
      <AdminShell title="Recruitment Not Found">
        <ClayCard className="p-8 text-center space-y-3">
          <p className="text-sm text-[#DB5262]">{error ?? "Recruitment not found."}</p>
          <Link href="/admin/recruitments">
            <ClayButton variant="primary" size="sm">Back to Recruitments</ClayButton>
          </Link>
        </ClayCard>
      </AdminShell>
    );
  }

  const r = data.recruitment;

  return (
    <AdminShell
      title={`Studio · ${r.title}`}
      subtitle={`${r.examination.organization.shortName} · ${r.examination.name} · PostgreSQL Source of Truth`}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/admin/recruitments" className="text-xs font-semibold text-[#7357D9] inline-flex items-center gap-1 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Recruitments
          </Link>
          <div className="flex flex-wrap gap-2">
            <Link href={`/jobs/${r.slug}`} target="_blank">
              <ClayButton variant="secondary" size="sm">Preview Public Profile</ClayButton>
            </Link>
            <Link href="/admin/studio/import">
              <ClayButton variant="primary" size="sm">Open DRPE JSON Importer</ClayButton>
            </Link>
          </div>
        </div>

        {message && (
          <ClayCard className="p-3 text-xs font-semibold text-[#239B76] border border-[#239B76]/30 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> {message}
          </ClayCard>
        )}
        {error && (
          <ClayCard className="p-3 text-xs font-semibold text-[#DB5262] border border-[#DB5262]/30">
            {error}
          </ClayCard>
        )}

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview & Dates", Calendar],
              ["posts", `Posts (${r.posts.length})`, Briefcase],
              ["stages", `Stages (${r.stages.length})`, Layers],
              ["syllabus", `Syllabus (${r.syllabi.length})`, BookOpen],
              ["provenance", `Sources & Provenance (${data.provenance.length})`, ShieldCheck],
              ["backlog", `Backlog (${data.backlogItems.length})`, FileWarning],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 rounded-[12px] text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                tab === key
                  ? "bg-[#7357D9] text-white"
                  : "bg-white text-[#4A5568] border border-[#E8EBF3]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="grid lg:grid-cols-2 gap-4">
            <ClayCard className="space-y-4">
              <h2 className="text-base font-bold text-[#142B50]">Recruitment Overview</h2>
              <form onSubmit={handleSaveOverview} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-[#4A5568] block mb-1">Title</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[#4A5568] block mb-1">Advt. Number</label>
                    <input value={advtNumber} onChange={(e) => setAdvtNumber(e.target.value)} className="w-full px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                  </div>
                  <div>
                    <label className="font-semibold text-[#4A5568] block mb-1">Total Vacancies</label>
                    <input type="number" value={totalVacancies} onChange={(e) => setTotalVacancies(Number(e.target.value))} className="w-full px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-[#4A5568] block mb-1">Exam Schedule Text</label>
                  <input value={examDateText} onChange={(e) => setExamDateText(e.target.value)} className="w-full px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                </div>
                <div>
                  <label className="font-semibold text-[#4A5568] block mb-1">Summary</label>
                  <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                </div>
                <ClayButton type="submit" variant="primary" size="sm">
                  <Save className="h-3.5 w-3.5" /> Save Overview to PostgreSQL
                </ClayButton>
              </form>
            </ClayCard>

            <ClayCard className="space-y-4">
              <h2 className="text-base font-bold text-[#142B50]">Important Dates ({r.dates.length})</h2>
              <div className="space-y-2 text-xs">
                {r.dates.map((d) => (
                  <div key={d.id} className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] flex justify-between">
                    <span className="font-semibold text-[#142B50]">{d.label}</span>
                    <span className="text-[#78849A]">{d.date.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddDate} className="flex gap-2 text-xs pt-2 border-t border-[#E8EBF3]">
                <input placeholder="Event label..." value={newDateLabel} onChange={(e) => setNewDateLabel(e.target.value)} className="flex-1 px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <input type="date" value={newDateValue} onChange={(e) => setNewDateValue(e.target.value)} className="px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <ClayButton type="submit" variant="secondary" size="sm"><Plus className="h-3.5 w-3.5" /> Add</ClayButton>
              </form>
            </ClayCard>
          </div>
        )}

        {tab === "posts" && (
          <div className="space-y-4">
            <ClayCard className="space-y-3">
              <h2 className="text-base font-bold text-[#142B50]">Independent Post Profiles ({r.posts.length})</h2>
              <div className="grid md:grid-cols-2 gap-3 text-xs">
                {r.posts.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-[#142B50] text-sm">{p.postName}</span>
                      {p.salary && <VerificationBadge status={p.salary.verificationStatus} />}
                    </div>
                    <p className="text-[#78849A]">{p.department} · {p.ministry}</p>
                    <p><strong>Pay:</strong> {p.salary?.payLevel ?? "N/A"}</p>
                    <p><strong>Age & Qual:</strong> {p.eligibility ? `${p.eligibility.minAge}-${p.eligibility.maxAge} yrs · ${p.eligibility.qualification}` : "N/A"}</p>
                    <p><strong>Vacancy Total:</strong> {p.vacancy?.total ?? "Pending PDF Break-up"}</p>
                  </div>
                ))}
              </div>
            </ClayCard>

            <ClayCard className="space-y-3">
              <h3 className="text-sm font-bold text-[#142B50]">Add / Upsert Post</h3>
              <form onSubmit={handleAddPost} className="grid md:grid-cols-3 gap-3 text-xs">
                <input placeholder="Post Name *" value={newPostName} onChange={(e) => setNewPostName(e.target.value)} className="px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <input placeholder="Slug (kebab-case) *" value={newPostSlug} onChange={(e) => setNewPostSlug(e.target.value)} className="px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <input placeholder="Department" value={newPostDept} onChange={(e) => setNewPostDept(e.target.value)} className="px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <input placeholder="Pay Level" value={newPostPayLevel} onChange={(e) => setNewPostPayLevel(e.target.value)} className="px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <input type="number" placeholder="Basic Pay" value={newPostBasic} onChange={(e) => setNewPostBasic(Number(e.target.value))} className="px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <input placeholder="Qualification" value={newPostQual} onChange={(e) => setNewPostQual(e.target.value)} className="px-3 py-2 rounded-[12px] border border-[#E8EBF3] bg-[#F8F9FD]" />
                <div className="md:col-span-3">
                  <ClayButton type="submit" variant="primary" size="sm"><Plus className="h-3.5 w-3.5" /> Save Post to PostgreSQL</ClayButton>
                </div>
              </form>
            </ClayCard>
          </div>
        )}

        {tab === "stages" && (
          <ClayCard className="space-y-3">
            <h2 className="text-base font-bold text-[#142B50]">Selection Stages ({r.stages.length})</h2>
            <div className="space-y-2 text-xs">
              {r.stages.map((s) => (
                <div key={s.id} className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex justify-between">
                  <div>
                    <span className="font-bold text-[#142B50]">{s.order}. {s.name}</span>
                    <span className="text-[#78849A] block">{s.mode} · {s.duration}</span>
                  </div>
                  <span className="font-bold text-[#7357D9]">{s.totalMarks} Marks</span>
                </div>
              ))}
            </div>
          </ClayCard>
        )}

        {tab === "syllabus" && (
          <ClayCard className="space-y-3">
            <h2 className="text-base font-bold text-[#142B50]">Linked Syllabi ({r.syllabi.length})</h2>
            {r.syllabi.length === 0 ? (
              <p className="text-xs text-[#78849A]">No structured syllabus linked yet. Use /api/admin/recruitments/{r.id} (upsert_syllabus) to add.</p>
            ) : (
              r.syllabi.map((syl) => (
                <div key={syl.id} className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-[#142B50]">{syl.title} (v{syl.version})</span>
                    <VerificationBadge status={syl.verificationStatus} />
                  </div>
                  <p className="text-[#78849A]">{syl.subjects.map((sub) => `${sub.name} (${sub.topics.length} units)`).join(" · ")}</p>
                </div>
              ))
            )}
          </ClayCard>
        )}

        {tab === "provenance" && (
          <ClayCard className="space-y-3 overflow-x-auto">
            <h2 className="text-base font-bold text-[#142B50]">Field-Level Provenance ({data.provenance.length})</h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8EBF3] text-[#78849A]">
                  <th className="pb-2">Field</th>
                  <th className="pb-2">Current Value</th>
                  <th className="pb-2">Source</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EBF3]">
                {data.provenance.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-3 font-semibold text-[#142B50]">{p.entityType}.{p.fieldIdentifier}</td>
                    <td className="py-2 pr-3">{p.currentValue}</td>
                    <td className="py-2 pr-3 text-[#7357D9]">{p.source.title}</td>
                    <td className="py-2 font-semibold">{p.verificationStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ClayCard>
        )}

        {tab === "backlog" && (
          <ClayCard className="space-y-3">
            <h2 className="text-base font-bold text-[#142B50]">Pending Research Backlog ({data.backlogItems.length})</h2>
            {data.backlogItems.map((b) => (
              <div key={b.id} className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] text-xs flex justify-between gap-3">
                <div>
                  <span className="font-bold text-[#142B50]">{b.informationCategory}</span>
                  <p className="text-[#78849A]">{b.reason}</p>
                </div>
                <span className="font-semibold text-[#7357D9] shrink-0">{b.status}</span>
              </div>
            ))}
          </ClayCard>
        )}
      </div>
    </AdminShell>
  );
}

export default function AdminRecruitmentEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[#6B7280]">Loading recruitment studio...</div>
      }
    >
      <AdminRecruitmentEditorInner params={params} />
    </Suspense>
  );
}
