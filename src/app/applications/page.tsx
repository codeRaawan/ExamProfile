"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PendingConfirmationsCard } from "@/components/monitoring/PendingConfirmationsCard";
import { MONITORING_EVENT_LABELS } from "@/lib/monitoringEngine";
import {
  ApplicationStatusBadge,
  ClayButton,
  ClayCard,
} from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { applicationFormSchema } from "@/lib/validation";
import { ApplicationStatus, UserApplication } from "@/types/examprofile";

const STATUS_OPTIONS: Array<{ value: ApplicationStatus; label: string }> = [
  { value: "INTERESTED", label: "Interested" },
  { value: "NOT_APPLIED", label: "Not Applied" },
  { value: "APPLIED", label: "Applied" },
  { value: "ADMIT_CARD_RELEASED", label: "Admit Card Released" },
  { value: "EXAMINATION_SCHEDULED", label: "Examination Scheduled" },
  { value: "APPEARED", label: "Appeared" },
  { value: "RESULT_AWAITED", label: "Result Awaited" },
  { value: "SELECTED", label: "Selected" },
  { value: "REJECTED", label: "Rejected" },
];

export default function ApplicationsPage() {
  const {
    applications,
    recruitments,
    documents,
    confirmationResponses,
    upsertApplication,
    deleteApplication,
  } = useExamProfile();

  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<"UPDATED_DESC" | "FEE_DESC">("UPDATED_DESC");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<UserApplication | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [formState, setFormState] = useState({
    recruitmentId: recruitments[0]?.id ?? "",
    status: "INTERESTED" as ApplicationStatus,
    applicationNumber: "",
    registrationNumber: "",
    applicationDate: "",
    feePaid: 0,
    notes: "",
    attachedDocIds: [] as string[],
  });

  const recMap = useMemo(
    () => new Map(recruitments.map((r) => [r.id, r])),
    [recruitments]
  );

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications
      .filter((app) => {
        if (statusFilter !== "ALL" && app.status !== statusFilter) return false;
        if (q) {
          const rec = recMap.get(app.recruitmentId);
          const hay = [
            rec?.title ?? "",
            app.applicationNumber,
            app.registrationNumber,
            app.notes,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "FEE_DESC") return b.feePaid - a.feePaid;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [applications, statusFilter, search, sortBy, recMap]);

  const openAddModal = () => {
    setEditingApp(null);
    setFormError(null);
    setFormState({
      recruitmentId: recruitments[0]?.id ?? "",
      status: "INTERESTED",
      applicationNumber: "",
      registrationNumber: "",
      applicationDate: new Date().toISOString().slice(0, 10),
      feePaid: 0,
      notes: "",
      attachedDocIds: [],
    });
    setModalOpen(true);
  };

  const openEditModal = (app: UserApplication) => {
    setEditingApp(app);
    setFormError(null);
    setFormState({
      recruitmentId: app.recruitmentId,
      status: app.status,
      applicationNumber: app.applicationNumber,
      registrationNumber: app.registrationNumber,
      applicationDate: app.applicationDate,
      feePaid: app.feePaid,
      notes: app.notes,
      attachedDocIds: app.attachedDocIds,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = applicationFormSchema.safeParse(formState);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid form input");
      return;
    }

    upsertApplication({
      id: editingApp?.id ?? `app-${Date.now()}`,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    });
    setModalOpen(false);
  };

  const toggleDocAttach = (docId: string) => {
    setFormState((prev) => ({
      ...prev,
      attachedDocIds: prev.attachedDocIds.includes(docId)
        ? prev.attachedDocIds.filter((id) => id !== docId)
        : [...prev.attachedDocIds, docId],
    }));
  };

  const totalFees = applications.reduce((sum, a) => sum + (a.feePaid || 0), 0);
  const appliedCount = applications.filter((a) =>
    ["APPLIED", "ADMIT_CARD_RELEASED", "EXAMINATION_SCHEDULED", "APPEARED", "RESULT_AWAITED", "SELECTED"].includes(a.status)
  ).length;

  return (
    <AppShell
      title="Application Tracker"
      subtitle="Track registrations, fees, attached documents, and exam milestones"
      showSearch={false}
    >
      {/* Pending Student Confirmations */}
      <PendingConfirmationsCard />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Total Tracked</span>
          <span className="text-2xl font-bold text-[#142B50]">{applications.length}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Applied / Active</span>
          <span className="text-2xl font-bold text-[#7357D9]">{appliedCount}</span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Interested / Draft</span>
          <span className="text-2xl font-bold text-[#E6A23C]">
            {applications.filter((a) => a.status === "INTERESTED").length}
          </span>
        </ClayCard>
        <ClayCard className="p-4">
          <span className="text-xs text-[#78849A] block">Total Fees Logged</span>
          <span className="text-2xl font-bold text-[#239B76]">
            ₹{totalFees.toLocaleString("en-IN")}
          </span>
        </ClayCard>
      </div>

      {/* Toolbar */}
      <ClayCard className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search application # or recruitment..."
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | "ALL")}
            className="px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
          >
            <option value="ALL">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort applications"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "UPDATED_DESC" | "FEE_DESC")}
            className="px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
          >
            <option value="UPDATED_DESC">Recently Updated</option>
            <option value="FEE_DESC">Highest Fee Paid</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#F3F5FA] p-1 rounded-[14px] border border-[#E8EBF3]">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              aria-label="Card View"
              className={`p-2 rounded-[10px] cursor-pointer ${
                viewMode === "card" ? "bg-white shadow-xs text-[#7357D9]" : "text-[#78849A]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table View"
              className={`p-2 rounded-[10px] cursor-pointer ${
                viewMode === "table" ? "bg-white shadow-xs text-[#7357D9]" : "text-[#78849A]"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <ClayButton variant="primary" size="sm" onClick={openAddModal}>
            <Plus className="h-4 w-4" /> Add Application
          </ClayButton>
        </div>
      </ClayCard>

      {/* Content */}
      {filteredApps.length === 0 ? (
        <ClayCard className="text-center py-12 space-y-3">
          <p className="text-base font-bold text-[#142B50]">No applications match your filter</p>
          <ClayButton variant="primary" size="sm" onClick={openAddModal}>
            <Plus className="h-4 w-4" /> Track a Recruitment
          </ClayButton>
        </ClayCard>
      ) : viewMode === "card" ? (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredApps.map((app) => {
            const rec = recMap.get(app.recruitmentId);
            return (
              <ClayCard key={app.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={rec ? `/jobs/${rec.slug}` : "/jobs"}
                      className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition block truncate"
                    >
                      {rec?.title ?? app.recruitmentId}
                    </Link>
                    <p className="text-xs text-[#78849A]">
                      Updated {app.updatedAt.slice(0, 10)} · Fee: ₹{app.feePaid}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={app.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8F9FD] p-3 rounded-[14px] border border-[#E8EBF3]">
                  <div>
                    <span className="text-[#78849A] block">Application #</span>
                    <span className="font-mono font-semibold text-[#142B50]">
                      {app.applicationNumber || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#78849A] block">Registration #</span>
                    <span className="font-mono font-semibold text-[#142B50]">
                      {app.registrationNumber || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#78849A] block">Official Event Status</span>
                    <span className="font-semibold text-[#7357D9]">
                      {app.officialEventStatus
                        ? MONITORING_EVENT_LABELS[app.officialEventStatus]
                        : "No recent event"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#78849A] block">Last Confirmed</span>
                    <span className="font-semibold text-[#17243A]">
                      {app.lastConfirmationAt ? app.lastConfirmationAt.slice(0, 10) : "Pending"}
                    </span>
                  </div>
                </div>

                {app.notes && (
                  <p className="text-xs text-[#17243A] bg-[#F0ECFF]/45 p-2.5 rounded-[12px]">
                    {app.notes}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[#E8EBF3]">
                  <select
                    aria-label="Quick update status"
                    value={app.status}
                    onChange={(e) =>
                      upsertApplication({
                        ...app,
                        status: e.target.value as ApplicationStatus,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(app)}
                      aria-label="Edit application"
                      className="p-2 rounded-[10px] bg-[#F8F9FD] text-[#142B50] hover:bg-[#F0ECFF] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteApplication(app.id)}
                      aria-label="Delete application"
                      className="p-2 rounded-[10px] bg-[#DB5262]/10 text-[#DB5262] hover:bg-[#DB5262]/20 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </ClayCard>
            );
          })}
        </div>
      ) : (
        <ClayCard className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-3 pr-4">Recruitment</th>
                <th className="pb-3 px-2">Status</th>
                <th className="pb-3 px-2">App #</th>
                <th className="pb-3 px-2">Fee Paid</th>
                <th className="pb-3 px-2">Docs</th>
                <th className="pb-3 pl-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {filteredApps.map((app) => {
                const rec = recMap.get(app.recruitmentId);
                return (
                  <tr key={app.id}>
                    <td className="py-3 pr-4 font-semibold text-[#142B50]">
                      {rec?.title ?? app.recruitmentId}
                    </td>
                    <td className="py-3 px-2">
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="py-3 px-2 font-mono text-xs">{app.applicationNumber || "—"}</td>
                    <td className="py-3 px-2">₹{app.feePaid}</td>
                    <td className="py-3 px-2 text-xs text-[#78849A]">
                      {app.attachedDocIds.length} linked
                    </td>
                    <td className="py-3 pl-2 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(app)}
                        className="text-xs font-semibold text-[#7357D9] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteApplication(app.id)}
                        className="text-xs font-semibold text-[#DB5262] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ClayCard>
      )}

      {/* Student Confirmation Audit Trail */}
      {confirmationResponses.length > 0 && (
        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">
            Confirmation Audit History ({confirmationResponses.length})
          </h2>
          <div className="space-y-2">
            {confirmationResponses.slice(0, 6).map((resp) => {
              const rec = recMap.get(resp.recruitmentId);
              return (
                <div
                  key={resp.id}
                  className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#142B50]">
                      {rec?.title ?? resp.recruitmentId}
                    </span>
                    <span className="text-[#78849A] ml-2">
                      Answered: <strong>{resp.response}</strong>
                    </span>
                  </div>
                  <span className="font-mono text-[#78849A]">
                    {resp.responseTimestamp.slice(0, 19).replace("T", " ")}
                  </span>
                </div>
              );
            })}
          </div>
        </ClayCard>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0C1C35]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <ClayCard className="w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#142B50]">
                {editingApp ? "Edit Application" : "Track New Application"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-8 w-8 rounded-full bg-[#F3F5FA] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-[12px] bg-[#DB5262]/10 text-[#DB5262] text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Recruitment
                </label>
                <select
                  value={formState.recruitmentId}
                  onChange={(e) => setFormState({ ...formState, recruitmentId: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                >
                  {recruitments.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value as ApplicationStatus })
                    }
                    className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Fee Paid (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formState.feePaid}
                    onChange={(e) =>
                      setFormState({ ...formState, feePaid: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Application Number
                  </label>
                  <input
                    type="text"
                    value={formState.applicationNumber}
                    onChange={(e) =>
                      setFormState({ ...formState, applicationNumber: e.target.value })
                    }
                    placeholder="Optional"
                    className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#78849A] block mb-1">
                    Registration Number
                  </label>
                  <input
                    type="text"
                    value={formState.registrationNumber}
                    onChange={(e) =>
                      setFormState({ ...formState, registrationNumber: e.target.value })
                    }
                    placeholder="Optional"
                    className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Personal Notes
                </label>
                <textarea
                  rows={2}
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  placeholder="Exam center preference, mock score notes..."
                  className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Attach Demo Document References
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {documents.map((doc) => {
                    const active = formState.attachedDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => toggleDocAttach(doc.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          active
                            ? "clay-inset-violet text-[#7357D9]"
                            : "bg-[#F3F5FA] text-[#78849A]"
                        }`}
                      >
                        {doc.category}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <ClayButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </ClayButton>
                <ClayButton type="submit" variant="primary">
                  Save Application
                </ClayButton>
              </div>
            </form>
          </ClayCard>
        </div>
      )}
    </AppShell>
  );
}
