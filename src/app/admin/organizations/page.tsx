"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, Edit3, Plus, Search } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { Organization, VerificationStatus } from "@/types/examprofile";

export default function AdminOrganizationsPage() {
  const { organizations, examinations, addOrganization, updateOrganization, recordAuditLog, profile } =
    useExamProfile();

  const [search, setSearch] = useState("");
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string>(organizations[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [shortName, setShortName] = useState("");
  const [type, setType] = useState<Organization["type"]>("State PSC");
  const [website, setWebsite] = useState("https://example.gov.in");
  const [portalUrl, setPortalUrl] = useState("");
  const [headquarters, setHeadquarters] = useState("New Delhi");
  const [contactInfo, setContactInfo] = useState("");
  const [state, setState] = useState("All India");
  const [isActive, setIsActive] = useState(true);
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("ILLUSTRATIVE_DEMO");

  const filteredOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organizations.filter(
      (o) =>
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.shortName.toLowerCase().includes(q) ||
        o.slug.toLowerCase().includes(q)
    );
  }, [organizations, search]);

  const startEdit = (org: Organization) => {
    setEditingOrg(org);
    setError(null);
    setName(org.name);
    setSlug(org.slug);
    setShortName(org.shortName);
    setType(org.type);
    setWebsite(org.website);
    setPortalUrl(org.portalUrl ?? "");
    setHeadquarters(org.headquarters ?? "");
    setContactInfo(org.contactInfo ?? "");
    setState(org.state ?? "All India");
    setIsActive(org.isActive ?? true);
    setVerificationStatus(org.verificationStatus ?? "ILLUSTRATIVE_DEMO");
  };

  const resetForm = () => {
    setEditingOrg(null);
    setError(null);
    setName("");
    setSlug("");
    setShortName("");
    setPortalUrl("");
    setContactInfo("");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedSlug = (slug || shortName)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-");

    if (!name.trim() || !shortName.trim() || !normalizedSlug) {
      setError("Name, Short Name, and Slug are required.");
      return;
    }

    // Duplicate slug / name guard
    const duplicate = organizations.find(
      (o) =>
        o.id !== editingOrg?.id &&
        (o.slug.toLowerCase() === normalizedSlug ||
          o.name.trim().toLowerCase() === name.trim().toLowerCase())
    );
    if (duplicate) {
      setError(
        `Duplicate organisation detected: "${duplicate.name}" (${duplicate.slug}) already exists.`
      );
      return;
    }

    setError(null);
    if (editingOrg) {
      updateOrganization({
        ...editingOrg,
        name: name.trim(),
        slug: normalizedSlug,
        shortName: shortName.trim(),
        type,
        website: website.trim(),
        portalUrl: portalUrl.trim() || undefined,
        headquarters: headquarters.trim() || undefined,
        contactInfo: contactInfo.trim() || undefined,
        state: state.trim(),
        isActive,
        verificationStatus,
      });
      resetForm();
    } else {
      const id = `org-${Date.now()}`;
      addOrganization({
        id,
        slug: normalizedSlug,
        name: name.trim(),
        shortName: shortName.trim(),
        type,
        website: website.trim(),
        portalUrl: portalUrl.trim() || undefined,
        headquarters: headquarters.trim() || undefined,
        contactInfo: contactInfo.trim() || undefined,
        state: state.trim(),
        isActive,
        verificationStatus,
        description: `Conducting authority (${type}) managed in ExamProfile Admin.`,
      });
      recordAuditLog({
        actorId: profile.email,
        actorRole: "ADMIN",
        action: "CREATE_ORGANISATION",
        entityType: "Organization",
        entityId: id,
        detail: `Created organisation ${name.trim()} (${normalizedSlug})`,
      });
      setSelectedOrgId(id);
      resetForm();
    }
  };

  const selectedOrg = organizations.find((o) => o.id === selectedOrgId) ?? organizations[0];
  const associatedExams = examinations.filter((e) => e.organizationId === selectedOrg?.id);

  return (
    <AdminShell
      title="Admin · Organisations"
      subtitle="Step 1 of Hierarchy: Create, edit, verify, and inspect conducting organisations"
    >
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <ClayCard className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#142B50]">
              {editingOrg ? `Edit: ${editingOrg.shortName}` : "Create Organisation"}
            </h2>
            {editingOrg && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[#7357D9] hover:underline cursor-pointer"
              >
                + New
              </button>
            )}
          </div>

          {error && (
            <p className="p-2.5 rounded-[12px] bg-[#DB5262]/10 text-[#DB5262] text-xs font-semibold">
              {error}
            </p>
          )}

          <form onSubmit={handleSave} className="space-y-2.5 text-sm">
            <input
              type="text"
              required
              placeholder="Organisation Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Short Name (e.g., SSC)"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
              />
              <input
                type="text"
                placeholder="Unique slug (e.g., ssc)"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] font-mono text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as Organization["type"])}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
              >
                <option value="Central Commission">Central Commission</option>
                <option value="State PSC">State PSC</option>
                <option value="Railway Board">Railway Board</option>
                <option value="Banking Body">Banking Body</option>
                <option value="State Board">State Board</option>
                <option value="Defence">Defence</option>
                <option value="PSU">PSU</option>
              </select>
              <input
                type="text"
                placeholder="Headquarters"
                value={headquarters}
                onChange={(e) => setHeadquarters(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
              />
            </div>
            <input
              type="url"
              placeholder="Official Website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
            />
            <input
              type="url"
              placeholder="Recruitment Portal URL (Optional)"
              value={portalUrl}
              onChange={(e) => setPortalUrl(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] text-xs"
            />
            <div className="grid grid-cols-2 gap-2 text-xs items-center">
              <select
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <option value="VERIFIED">VERIFIED</option>
                <option value="UNVERIFIED">UNVERIFIED</option>
                <option value="ILLUSTRATIVE_DEMO">ILLUSTRATIVE_DEMO</option>
              </select>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-[#142B50]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#7357D9]"
                />
                Active Status
              </label>
            </div>
            <ClayButton type="submit" variant="primary" size="sm" className="w-full">
              <Plus className="h-4 w-4" />
              {editingOrg ? "Save Organisation" : "Create Organisation"}
            </ClayButton>
          </form>
        </ClayCard>

        <div className="lg:col-span-8 space-y-4">
          <ClayCard className="space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search organisations by name, short name, or slug..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-[#F8F9FD] border border-[#E8EBF3]"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                    <th className="pb-2">Organisation</th>
                    <th className="pb-2">Type / HQ</th>
                    <th className="pb-2">Exams</th>
                    <th className="pb-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBF3]">
                  {filteredOrgs.map((o) => {
                    const count = examinations.filter((e) => e.organizationId === o.id).length;
                    return (
                      <tr
                        key={o.id}
                        onClick={() => setSelectedOrgId(o.id)}
                        className={`cursor-pointer ${
                          selectedOrgId === o.id ? "bg-[#F0ECFF]/40" : ""
                        }`}
                      >
                        <td className="py-2.5 pr-3">
                          <p className="font-bold text-[#142B50]">
                            {o.shortName} — {o.name}
                          </p>
                          <p className="text-[11px] font-mono text-[#78849A]">{o.slug}</p>
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-[#78849A]">
                          {o.type} · {o.headquarters ?? o.state ?? "India"}
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-[#7357D9]">{count}</td>
                        <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEdit(o);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#142B50] hover:text-[#7357D9] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </button>
                          <Link
                            href={`/admin/exams?org=${o.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7357D9] hover:underline"
                          >
                            Exams <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ClayCard>

          {selectedOrg && (
            <ClayCard className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4.5 w-4.5 text-[#7357D9]" />
                  <h3 className="text-base font-bold text-[#142B50]">
                    {selectedOrg.name} — Associated Examinations ({associatedExams.length})
                  </h3>
                </div>
                <VerificationBadge
                  status={selectedOrg.verificationStatus ?? "ILLUSTRATIVE_DEMO"}
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                {associatedExams.map((ex) => (
                  <Link
                    key={ex.id}
                    href={`/admin/recruitments?org=${selectedOrg.id}&exam=${ex.id}`}
                    className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] hover:border-[#7357D9]/40 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-[#142B50]">{ex.shortName}</p>
                      <p className="text-[#78849A]">{ex.name}</p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#7357D9]" />
                  </Link>
                ))}
              </div>
            </ClayCard>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
