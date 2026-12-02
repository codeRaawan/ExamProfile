"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Building2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { normalizeSlug } from "@/lib/validators/organisationExamination";
import { VerificationStatus } from "@/types/examprofile";

interface OrgRow {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  type: string;
  website: string;
  portalUrl: string | null;
  logoUrl: string | null;
  headquarters: string | null;
  state: string | null;
  city: string | null;
  contactInfo: string | null;
  isActive: boolean;
  isArchived: boolean;
  verificationStatus: VerificationStatus;
  officialSourceUrl: string | null;
  sourceTitle: string | null;
  description: string;
  updatedAt: string;
  _count: { examinations: number };
}

const ORG_TYPES = [
  "Central Government",
  "Central Commission",
  "State Government",
  "State PSC",
  "State Board",
  "Constitutional Body",
  "Statutory Body",
  "Public Sector Undertaking",
  "Banking Body",
  "Railway Board",
  "Defence",
  "Other",
];

export default function AdminOrganizationsPage() {
  const [items, setItems] = useState<OrgRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"active" | "inactive" | "archived" | "all">("active");
  const [verificationFilter, setVerificationFilter] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "createdAt" | "updatedAt" | "examinationCount">("name");

  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create form fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [shortName, setShortName] = useState("");
  const [type, setType] = useState("Central Commission");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [portalUrl, setPortalUrl] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [headquarters, setHeadquarters] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [officialSourceUrl, setOfficialSourceUrl] = useState("");
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>("UNVERIFIED");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchOrganisations = useCallback(async () => {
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
        ...(typeFilter ? { type: typeFilter } : {}),
        ...(verificationFilter ? { verificationStatus: verificationFilter } : {}),
      });
      const res = await fetch(`/api/admin/organisations?${qs.toString()}`);
      if (res.status === 401 || res.status === 403) {
        setPermissionDenied(true);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load organisations.");
        return;
      }
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      setError("Network error while loading organisations.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, sortBy, search, typeFilter, verificationFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchOrganisations();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchOrganisations]);

  const handleCreate = async (e: React.FormEvent, saveAsDraft = false) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/organisations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || normalizeSlug(shortName || name),
          shortName,
          type,
          description,
          website,
          portalUrl: portalUrl || null,
          logoUrl: logoUrl || null,
          headquarters: headquarters || null,
          state: state || null,
          city: city || null,
          officialSourceUrl: officialSourceUrl || null,
          verificationStatus,
          isActive: saveAsDraft ? false : isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Failed to create organisation.");
        return;
      }
      setSuccessMsg(`Created organisation "${data.organisation.shortName}".`);
      setShowCreate(false);
      setName("");
      setSlug("");
      setSlugTouched(false);
      setShortName("");
      setDescription("");
      setWebsite("");
      setPortalUrl("");
      await fetchOrganisations();
    } catch {
      setFormError("Network error while creating organisation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveToggle = async (org: OrgRow) => {
    const endpoint = org.isArchived
      ? `/api/admin/organisations/${org.id}/reactivate`
      : `/api/admin/organisations/${org.id}/archive`;
    const res = await fetch(endpoint, { method: "POST" });
    if (res.ok) {
      await fetchOrganisations();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Action failed.");
    }
  };

  return (
    <AdminShell
      title="Organisation Management"
      subtitle="PostgreSQL-backed recruiting bodies, commissions, boards, and verification metadata"
    >
      {permissionDenied ? (
        <ClayCard className="p-6 text-center space-y-3">
          <p className="text-sm font-bold text-[#142B50]">
            Administrator sign-in with ORGANISATION_READ / ORGANISATION_MANAGE permission is required.
          </p>
          <Link href="/login">
            <ClayButton>Sign In as Admin</ClayButton>
          </Link>
        </ClayCard>
      ) : (
        <div className="space-y-4">
          {/* Toolbar */}
          <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[220px] flex-1 max-w-sm">
                <Search className="h-4 w-4 text-[#78849A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search name, short name, or slug..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="">All Types</option>
                {ORG_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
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
                <option value="inactive">Draft / Inactive</option>
                <option value="archived">Archived</option>
                <option value="all">All Statuses</option>
              </select>

              <select
                value={verificationFilter}
                onChange={(e) => {
                  setVerificationFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="">All Verification</option>
                <option value="VERIFIED">Verified</option>
                <option value="UNVERIFIED">Unverified</option>
                <option value="ILLUSTRATIVE_DEMO">Illustrative Demo</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="name">Sort: Name</option>
                <option value="examinationCount">Sort: Exam Count</option>
                <option value="updatedAt">Sort: Recently Updated</option>
                <option value="createdAt">Sort: Created Date</option>
              </select>
            </div>

            <ClayButton type="button" size="sm" onClick={() => setShowCreate((v) => !v)}>
              <Plus className="h-4 w-4" />
              {showCreate ? "Close Form" : "Create Organisation"}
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

          {/* Create Organisation Form */}
          {showCreate && (
            <ClayCard className="p-5 space-y-4">
              <h2 className="text-base font-extrabold text-[#142B50]">Create New Organisation</h2>
              {formError && (
                <div className="p-3 rounded-[12px] bg-[#DB5262]/10 text-xs font-semibold text-[#DB5262]">
                  {formError}
                </div>
              )}
              <form onSubmit={(e) => void handleCreate(e, false)} className="grid md:grid-cols-2 gap-3.5">
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Organisation Name *</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setName(val);
                      if (!slugTouched) setSlug(normalizeSlug(val));
                    }}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Short Name *</span>
                  <input
                    required
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="e.g. SSC"
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Slug *</span>
                  <input
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(normalizeSlug(e.target.value));
                    }}
                    placeholder="e.g. ssc"
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Classification Type *</span>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  >
                    {ORG_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Official Website *</span>
                  <input
                    type="url"
                    required
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://ssc.gov.in"
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Recruitment Portal URL</span>
                  <input
                    type="url"
                    value={portalUrl}
                    onChange={(e) => setPortalUrl(e.target.value)}
                    placeholder="https://ssc.gov.in/portal"
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Logo URL</span>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Headquarters / State / City</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      value={headquarters}
                      onChange={(e) => setHeadquarters(e.target.value)}
                      placeholder="HQ"
                      className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                    <input
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="State"
                      className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="px-2.5 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                    />
                  </div>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Official Source URL</span>
                  <input
                    type="url"
                    value={officialSourceUrl}
                    onChange={(e) => setOfficialSourceUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-bold text-[#142B50]">Verification Status</span>
                  <select
                    value={verificationStatus}
                    onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  >
                    <option value="UNVERIFIED">Unverified</option>
                    <option value="VERIFIED">Verified</option>
                    <option value="ILLUSTRATIVE_DEMO">Illustrative Demo</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs md:col-span-2">
                  <span className="font-bold text-[#142B50]">Description *</span>
                  <textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                  />
                </label>

                <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#142B50]">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="accent-[#7357D9]"
                    />
                    Publish as Active immediately
                  </label>
                  <div className="flex gap-2">
                    <ClayButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={submitting}
                      onClick={(e) => void handleCreate(e, true)}
                    >
                      Save Draft
                    </ClayButton>
                    <ClayButton type="submit" size="sm" disabled={submitting}>
                      {submitting ? "Saving..." : "Save Organisation"}
                    </ClayButton>
                  </div>
                </div>
              </form>
            </ClayCard>
          )}

          {/* Table */}
          <ClayCard className="p-0 overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#78849A]">Loading organisations...</div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Building2 className="h-8 w-8 text-[#78849A] mx-auto" />
                <p className="text-sm font-bold text-[#142B50]">No organisations match your filters</p>
                <p className="text-xs text-[#78849A]">Adjust search terms or create a new organisation.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#F8F9FD] border-b border-[#E8EBF3] text-[#78849A]">
                    <tr>
                      <th className="py-3 px-4 font-bold">Organisation</th>
                      <th className="py-3 px-4 font-bold">Type</th>
                      <th className="py-3 px-4 font-bold">Exams</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                      <th className="py-3 px-4 font-bold">Verification</th>
                      <th className="py-3 px-4 font-bold">Updated</th>
                      <th className="py-3 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EBF3]">
                    {items.map((org) => (
                      <tr key={org.id} className="hover:bg-[#F8F9FD]/60">
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#142B50]">
                            <Link href={`/admin/organizations/${org.id}`} className="hover:text-[#7357D9]">
                              {org.name} ({org.shortName})
                            </Link>
                          </div>
                          <div className="text-[11px] text-[#78849A] flex items-center gap-2">
                            <span>/{org.slug}</span>
                            <a
                              href={org.website}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#7357D9] hover:underline"
                            >
                              Portal <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#17243A]">{org.type}</td>
                        <td className="py-3 px-4 font-bold text-[#142B50]">{org._count.examinations}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              org.isArchived
                                ? "bg-[#78849A]/15 text-[#78849A]"
                                : org.isActive
                                  ? "bg-[#239B76]/15 text-[#239B76]"
                                  : "bg-[#E6A23C]/15 text-[#E6A23C]"
                            }`}
                          >
                            {org.isArchived ? "Archived" : org.isActive ? "Active" : "Draft"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <VerificationBadge status={org.verificationStatus} />
                        </td>
                        <td className="py-3 px-4 text-[#78849A]">
                          {new Date(org.updatedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <Link href={`/admin/organizations/${org.id}`}>
                            <ClayButton variant="secondary" size="sm">
                              View / Edit
                            </ClayButton>
                          </Link>
                          <ClayButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleArchiveToggle(org)}
                          >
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ClayCard>

          {/* Pagination */}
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
