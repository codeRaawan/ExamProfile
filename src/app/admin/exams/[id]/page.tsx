"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ArrowLeft, RotateCcw, Save } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { VerificationStatus } from "@/types/examprofile";

interface ExamDetail {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: string;
  frequency: string;
  description: string;
  conductingAuthority: string | null;
  examUrl: string | null;
  notificationPortalUrl: string | null;
  syllabusUrl: string | null;
  resultPortalUrl: string | null;
  examMode: string | null;
  languageAvailability: string | null;
  isArchived: boolean;
  verificationStatus: VerificationStatus;
  organization: { id: string; name: string; shortName: string; slug: string };
  recruitments: Array<{ id: string; slug: string; title: string; year: number; status: string }>;
  auditLogs: Array<{ id: string; action: string; detail: string; createdAt: string }>;
}

function AdminExamDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [frequency, setFrequency] = useState("Annual");
  const [examUrl, setExamUrl] = useState("");
  const [description, setDescription] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/admin/examinations/${id}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Unable to load examination.");
      setLoading(false);
      return;
    }
    const ex: ExamDetail = data.examination;
    setExam(ex);
    setName(ex.name);
    setShortName(ex.shortName);
    setFrequency(ex.frequency);
    setExamUrl(ex.examUrl ?? "");
    setDescription(ex.description);
    setLoading(false);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    const res = await fetch(`/api/admin/examinations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        shortName,
        frequency,
        examUrl: examUrl || null,
        description,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to update examination.");
      return;
    }
    setSavedMsg("Examination updated successfully.");
    await load();
  };

  const handleArchiveToggle = async () => {
    if (!exam) return;
    const endpoint = exam.isArchived
      ? `/api/admin/examinations/${id}/reactivate`
      : `/api/admin/examinations/${id}/archive`;
    const res = await fetch(endpoint, { method: "POST" });
    if (res.ok) await load();
  };

  return (
    <AdminShell title="Examination Detail" subtitle="Edit examination metadata and inspect linked cycles">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/admin/exams" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7357D9]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Examinations
          </Link>
          {exam && (
            <div className="flex gap-2">
              <Link href="/admin/recruitments">
                <ClayButton variant="secondary" size="sm">
                  Recruitment Cycles (Stage 5)
                </ClayButton>
              </Link>
              <ClayButton type="button" variant="secondary" size="sm" onClick={() => void handleArchiveToggle()}>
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
            </div>
          )}
        </div>

        {loading ? (
          <ClayCard className="p-6 text-xs text-[#78849A]">Loading examination...</ClayCard>
        ) : error && !exam ? (
          <ClayCard className="p-6 text-xs font-semibold text-[#DB5262]">{error}</ClayCard>
        ) : exam ? (
          <div className="grid lg:grid-cols-3 gap-5">
            <ClayCard className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#142B50]">
                    {exam.name} ({exam.shortName})
                  </h2>
                  <p className="text-xs text-[#78849A]">
                    Parent:{" "}
                    <Link href={`/admin/organizations/${exam.organization.id}`} className="font-bold text-[#7357D9]">
                      {exam.organization.name} ({exam.organization.shortName})
                    </Link>{" "}
                    · {exam.category}
                  </p>
                </div>
                <VerificationBadge status={exam.verificationStatus} />
              </div>

              {error && <div className="p-3 rounded-[12px] bg-[#DB5262]/10 text-xs text-[#DB5262]">{error}</div>}
              {savedMsg && <div className="p-3 rounded-[12px] bg-[#239B76]/10 text-xs text-[#239B76]">{savedMsg}</div>}

              <form onSubmit={handleSave} className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Name</span>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Short Name</span>
                    <input
                      value={shortName}
                      onChange={(e) => setShortName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Frequency</span>
                    <input
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Official URL</span>
                    <input
                      type="url"
                      value={examUrl}
                      onChange={(e) => setExamUrl(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-bold text-[#142B50]">Description</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>
                <ClayButton type="submit" size="sm">
                  <Save className="h-3.5 w-3.5" /> Save Changes
                </ClayButton>
              </form>
            </ClayCard>

            <div className="space-y-4">
              <ClayCard className="space-y-3">
                <h3 className="text-sm font-extrabold text-[#142B50]">
                  Recruitment Cycles ({exam.recruitments.length})
                </h3>
                {exam.recruitments.length === 0 ? (
                  <p className="text-xs text-[#78849A]">No recruitment cycles linked yet.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {exam.recruitments.map((r) => (
                      <li key={r.id} className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3]">
                        <p className="font-bold text-[#142B50]">{r.title}</p>
                        <p className="text-[11px] text-[#78849A]">
                          Year {r.year} · {r.status}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </ClayCard>

              <ClayCard className="space-y-3">
                <h3 className="text-sm font-extrabold text-[#142B50]">Audit History</h3>
                {exam.auditLogs.length === 0 ? (
                  <p className="text-xs text-[#78849A]">No audit entries yet.</p>
                ) : (
                  <ul className="space-y-2 text-[11px]">
                    {exam.auditLogs.map((log) => (
                      <li key={log.id} className="p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3]">
                        <p className="font-bold text-[#142B50]">{log.action}</p>
                        <p className="text-[#78849A]">{log.detail}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </ClayCard>
            </div>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}

export default function AdminExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F5FA]" />}>
      <AdminExamDetailContent params={params} />
    </Suspense>
  );
}
