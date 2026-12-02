"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Archive, Plus, RotateCcw, Save } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { VerificationStatus } from "@/types/examprofile";

interface OrgDetail {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  type: string;
  website: string;
  portalUrl: string | null;
  headquarters: string | null;
  state: string | null;
  city: string | null;
  contactInfo: string | null;
  description: string;
  isActive: boolean;
  isArchived: boolean;
  verificationStatus: VerificationStatus;
  recruitmentCount: number;
  createdAt: string;
  updatedAt: string;
  examinations: Array<{
    id: string;
    name: string;
    shortName: string;
    slug: string;
    category: string;
    isArchived: boolean;
    _count: { recruitments: number };
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    detail: string;
    actorId: string;
    createdAt: string;
  }>;
}

function AdminOrganizationDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [org, setOrg] = useState<OrgDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [website, setWebsite] = useState("");
  const [portalUrl, setPortalUrl] = useState("");
  const [description, setDescription] = useState("");
  const [headquarters, setHeadquarters] = useState("");
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>("UNVERIFIED");
  const [dirty, setDirty] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/admin/organisations/${id}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Unable to load organisation.");
      setLoading(false);
      return;
    }
    const o: OrgDetail = data.organisation;
    setOrg(o);
    setName(o.name);
    setShortName(o.shortName);
    setWebsite(o.website);
    setPortalUrl(o.portalUrl ?? "");
    setDescription(o.description);
    setHeadquarters(o.headquarters ?? "");
    setVerificationStatus(o.verificationStatus);
    setDirty(false);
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
    const res = await fetch(`/api/admin/organisations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        shortName,
        website,
        portalUrl: portalUrl || null,
        description,
        headquarters: headquarters || null,
        verificationStatus,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to update organisation.");
      return;
    }
    setSavedMsg("Organisation updated successfully.");
    await load();
  };

  const handleArchiveToggle = async () => {
    if (!org) return;
    const endpoint = org.isArchived
      ? `/api/admin/organisations/${id}/reactivate`
      : `/api/admin/organisations/${id}/archive`;
    const res = await fetch(endpoint, { method: "POST" });
    if (res.ok) {
      await load();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to update archive status.");
    }
  };

  return (
    <AdminShell title="Organisation Detail" subtitle="Edit metadata, review examinations, and audit history">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/admin/organizations" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7357D9]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Organisations
          </Link>
          {org && (
            <div className="flex gap-2">
              {!org.isArchived && (
                <Link href={`/admin/exams?org=${org.id}&create=1`}>
                  <ClayButton size="sm">
                    <Plus className="h-3.5 w-3.5" /> Create Examination
                  </ClayButton>
                </Link>
              )}
              <ClayButton type="button" variant="secondary" size="sm" onClick={() => void handleArchiveToggle()}>
                {org.isArchived ? (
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
          <ClayCard className="p-6 text-xs text-[#78849A]">Loading organisation...</ClayCard>
        ) : error && !org ? (
          <ClayCard className="p-6 text-xs font-semibold text-[#DB5262]">{error}</ClayCard>
        ) : org ? (
          <div className="grid lg:grid-cols-3 gap-5">
            <ClayCard className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#142B50]">
                    {org.name} ({org.shortName})
                  </h2>
                  <p className="text-xs text-[#78849A]">
                    Slug: /{org.slug} · {org.examinations.length} exam(s) · {org.recruitmentCount} cycle(s)
                  </p>
                </div>
                <VerificationBadge status={org.verificationStatus} />
              </div>

              {error && (
                <div className="p-3 rounded-[12px] bg-[#DB5262]/10 text-xs font-semibold text-[#DB5262]">{error}</div>
              )}
              {savedMsg && (
                <div className="p-3 rounded-[12px] bg-[#239B76]/10 text-xs font-semibold text-[#239B76]">{savedMsg}</div>
              )}
              {dirty && (
                <div className="p-2.5 rounded-[12px] bg-[#E6A23C]/15 text-xs font-semibold text-[#142B50]">
                  You have unsaved changes.
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Name</span>
                    <input
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Short Name</span>
                    <input
                      value={shortName}
                      onChange={(e) => {
                        setShortName(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Website</span>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => {
                        setWebsite(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Recruitment Portal</span>
                    <input
                      type="url"
                      value={portalUrl}
                      onChange={(e) => {
                        setPortalUrl(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Headquarters</span>
                    <input
                      value={headquarters}
                      onChange={(e) => {
                        setHeadquarters(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#142B50]">Verification Status</span>
                    <select
                      value={verificationStatus}
                      onChange={(e) => {
                        setVerificationStatus(e.target.value as VerificationStatus);
                        setDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    >
                      <option value="VERIFIED">Verified</option>
                      <option value="UNVERIFIED">Unverified</option>
                      <option value="ILLUSTRATIVE_DEMO">Illustrative Demo</option>
                    </select>
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-bold text-[#142B50]">Description</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      setDirty(true);
                    }}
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
                <h3 className="text-sm font-extrabold text-[#142B50]">Associated Examinations</h3>
                {org.examinations.length === 0 ? (
                  <p className="text-xs text-[#78849A]">No examinations linked yet.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {org.examinations.map((ex) => (
                      <li key={ex.id} className="p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3]">
                        <Link href={`/admin/exams/${ex.id}`} className="font-bold text-[#142B50] hover:text-[#7357D9]">
                          {ex.shortName}
                        </Link>
                        <p className="text-[11px] text-[#78849A]">
                          {ex.category} · {ex._count.recruitments} cycle(s)
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </ClayCard>

              <ClayCard className="space-y-3">
                <h3 className="text-sm font-extrabold text-[#142B50]">Activity History</h3>
                {org.auditLogs.length === 0 ? (
                  <p className="text-xs text-[#78849A]">No audit entries recorded yet.</p>
                ) : (
                  <ul className="space-y-2 text-[11px]">
                    {org.auditLogs.map((log) => (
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

export default function AdminOrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F5FA]" />}>
      <AdminOrganizationDetailContent params={params} />
    </Suspense>
  );
}
