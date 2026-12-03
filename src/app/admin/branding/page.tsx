"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { BrandLogo } from "@/components/branding/BrandLogo";
import {
  BrandingAssetRecord,
  BrandingLogoTypeValue,
  BrandingVerificationStatusType,
} from "@/lib/branding";
import { CheckCircle2, ExternalLink, Image as ImageIcon, Upload } from "lucide-react";

interface OrgBrandingRow {
  id: string;
  slug: string;
  shortName: string;
  name: string;
  website: string;
  logoUrl: string | null;
  brandingAsset: BrandingAssetRecord | null;
  _count: { examinations: number };
}

interface ExamBrandingRow {
  id: string;
  slug: string;
  shortName: string;
  name: string;
  organizationId: string;
  organization: {
    id: string;
    shortName: string;
    name: string;
    logoUrl: string | null;
    brandingAsset: BrandingAssetRecord | null;
  };
  brandingAsset: BrandingAssetRecord | null;
  _count: { recruitments: number };
}

export default function AdminBrandingPage() {
  const [tab, setTab] = useState<"orgs" | "exams">("orgs");
  const [orgs, setOrgs] = useState<OrgBrandingRow[]>([]);
  const [exams, setExams] = useState<ExamBrandingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    entityType: "ORGANIZATION" | "EXAMINATION";
    entityId: string;
    label: string;
    slug: string;
    logoType: BrandingLogoTypeValue;
    assetPath: string;
    sourceUrl: string;
    verificationStatus: BrandingVerificationStatusType;
    altText: string;
    isActive: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadRegistry = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/branding", { credentials: "same-origin" });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to load branding registry.");
        return;
      }
      setOrgs(data.organizations ?? []);
      setExams(data.examinations ?? []);
    } catch {
      setError("Network error loading branding registry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/branding", { credentials: "same-origin" })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setError(data?.error || "Failed to load branding registry.");
          return;
        }
        setOrgs(data.organizations ?? []);
        setExams(data.examinations ?? []);
      })
      .catch(() => {
        if (active) setError("Network error loading branding registry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("slug", editing.slug);
    const res = await fetch("/api/admin/branding/upload", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error || "Logo upload failed.");
      return;
    }
    setEditing({ ...editing, assetPath: data.assetPath });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/branding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: editing.entityType,
          entityId: editing.entityId,
          logoType: editing.logoType,
          assetPath: editing.assetPath || null,
          sourceUrl: editing.sourceUrl || null,
          verificationStatus: editing.verificationStatus,
          altText: editing.altText,
          isActive: editing.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to save branding asset.");
        return;
      }
      setNotice(`Saved branding for ${editing.label}.`);
      setEditing(null);
      await loadRegistry();
    } catch {
      setError("Network error saving branding.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Official Branding Registry"
      subtitle="Verify, upload, and audit official organisation & examination logos"
    >
      {error && (
        <div className="p-3.5 rounded-[14px] bg-[#DB5262]/10 text-[#DB5262] text-sm font-semibold">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-[14px] bg-[#179469]/10 text-[#179469] text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab("orgs")}
          className={`px-4 py-2 rounded-[14px] text-xs font-bold cursor-pointer ${
            tab === "orgs" ? "bg-[#142B50] text-white" : "bg-white text-[#4F5D75] border border-[#E8EBF3]"
          }`}
        >
          Organisations ({orgs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("exams")}
          className={`px-4 py-2 rounded-[14px] text-xs font-bold cursor-pointer ${
            tab === "exams" ? "bg-[#142B50] text-white" : "bg-white text-[#4F5D75] border border-[#E8EBF3]"
          }`}
        >
          Examinations ({exams.length})
        </button>
      </div>

      {editing && (
        <ClayCard className="p-5 space-y-4 border-2 border-[#7357D9]/30">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#142B50]">
              Edit Branding — {editing.label}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-semibold text-[#78849A] hover:text-[#142B50]"
            >
              Cancel
            </button>
          </div>
          <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Logo Type</label>
              <select
                value={editing.logoType}
                onChange={(e) =>
                  setEditing({ ...editing, logoType: e.target.value as BrandingLogoTypeValue })
                }
                className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="ORGANISATION_LOGO">Organisation Logo</option>
                <option value="EXAMINATION_LOGO">Examination-Specific Logo</option>
                <option value="OFFICIAL_EMBLEM">Official State/Govt Emblem</option>
                <option value="PLACEHOLDER">Neutral Placeholder</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Verification Status
              </label>
              <select
                value={editing.verificationStatus}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    verificationStatus: e.target.value as BrandingVerificationStatusType,
                  })
                }
                className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="VERIFIED_OFFICIAL">VERIFIED_OFFICIAL</option>
                <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                <option value="SOURCE_UNAVAILABLE">SOURCE_UNAVAILABLE</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Local Asset Path or HTTPS URL
              </label>
              <input
                type="text"
                value={editing.assetPath}
                onChange={(e) => setEditing({ ...editing, assetPath: e.target.value })}
                placeholder="/branding/orgs/ssc.webp"
                className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Official Source URL
              </label>
              <input
                type="url"
                value={editing.sourceUrl}
                onChange={(e) => setEditing({ ...editing, sourceUrl: e.target.value })}
                placeholder="https://ssc.gov.in/..."
                className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Alt Text *</label>
              <input
                type="text"
                required
                value={editing.altText}
                onChange={(e) => setEditing({ ...editing, altText: e.target.value })}
                className="w-full px-3 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-[#F3F5FA] border border-[#E8EBF3] text-xs font-semibold cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-[#7357D9]" />
                <span>Upload PNG / WEBP / SVG (max 1 MB)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleUploadFile}
                  className="hidden"
                />
              </label>
              <ClayButton type="submit" variant="primary" disabled={saving}>
                <ImageIcon className="h-4 w-4" />
                {saving ? "Saving..." : "Save Branding Asset"}
              </ClayButton>
            </div>
          </form>
        </ClayCard>
      )}

      {loading ? (
        <ClayCard className="p-6 text-sm text-[#78849A]">Loading branding registry...</ClayCard>
      ) : tab === "orgs" ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgs.map((org) => {
            const status = org.brandingAsset?.verificationStatus ?? "SOURCE_UNAVAILABLE";
            return (
              <ClayCard key={org.id} className="p-4 space-y-3 bg-white">
                <div className="flex items-start gap-3">
                  <BrandLogo
                    organizationId={org.id}
                    organizationShortName={org.shortName}
                    organizationName={org.name}
                    organizationLogoUrl={org.logoUrl}
                    organizationBranding={org.brandingAsset}
                    size="md"
                    showVerifiedBadge
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#142B50] truncate">{org.shortName}</p>
                    <p className="text-xs text-[#78849A] line-clamp-2">{org.name}</p>
                    <p className="text-[11px] font-semibold mt-1 text-[#7357D9]">
                      {status} · {org._count.examinations} exams
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8EBF3]">
                  {org.brandingAsset?.sourceUrl ? (
                    <a
                      href={org.brandingAsset.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#7357D9] hover:underline truncate"
                    >
                      Source <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-xs text-[#78849A]">No source URL</span>
                  )}
                  <ClayButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setEditing({
                        entityType: "ORGANIZATION",
                        entityId: org.id,
                        label: org.shortName,
                        slug: org.slug,
                        logoType: org.brandingAsset?.logoType ?? "ORGANISATION_LOGO",
                        assetPath: org.brandingAsset?.assetPath ?? org.logoUrl ?? "",
                        sourceUrl: org.brandingAsset?.sourceUrl ?? org.website,
                        verificationStatus:
                          org.brandingAsset?.verificationStatus ?? "PENDING_VERIFICATION",
                        altText: org.brandingAsset?.altText ?? `${org.name} Official Logo`,
                        isActive: org.brandingAsset?.isActive ?? true,
                      })
                    }
                  >
                    Manage
                  </ClayButton>
                </div>
              </ClayCard>
            );
          })}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {exams.map((ex) => {
            const hasOwnLogo = Boolean(ex.brandingAsset?.assetPath);
            return (
              <ClayCard key={ex.id} className="p-4 space-y-3 bg-white">
                <div className="flex items-start gap-3">
                  <BrandLogo
                    organizationId={ex.organization.id}
                    organizationShortName={ex.organization.shortName}
                    organizationName={ex.organization.name}
                    organizationLogoUrl={ex.organization.logoUrl}
                    organizationBranding={ex.organization.brandingAsset}
                    examinationShortName={ex.shortName}
                    examinationName={ex.name}
                    examinationBranding={ex.brandingAsset}
                    size="md"
                    showVerifiedBadge
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#142B50] truncate">{ex.shortName}</p>
                    <p className="text-xs text-[#78849A] line-clamp-2">{ex.name}</p>
                    <p className="text-[11px] font-semibold mt-1 text-[#4F5D75]">
                      {hasOwnLogo
                        ? `Exam-specific (${ex.brandingAsset?.verificationStatus})`
                        : `Inherits ${ex.organization.shortName}`}{" "}
                      · {ex._count.recruitments} cycles
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end pt-2 border-t border-[#E8EBF3]">
                  <ClayButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setEditing({
                        entityType: "EXAMINATION",
                        entityId: ex.id,
                        label: ex.shortName,
                        slug: ex.slug,
                        logoType: ex.brandingAsset?.logoType ?? "EXAMINATION_LOGO",
                        assetPath: ex.brandingAsset?.assetPath ?? "",
                        sourceUrl: ex.brandingAsset?.sourceUrl ?? "",
                        verificationStatus:
                          ex.brandingAsset?.verificationStatus ?? "PENDING_VERIFICATION",
                        altText: ex.brandingAsset?.altText ?? `${ex.name} Official Logo`,
                        isActive: ex.brandingAsset?.isActive ?? true,
                      })
                    }
                  >
                    {hasOwnLogo ? "Edit Exam Logo" : "Set Exam Logo"}
                  </ClayButton>
                </div>
              </ClayCard>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
