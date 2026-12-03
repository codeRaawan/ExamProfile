"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ClipboardCheck, ExternalLink, Search, XCircle } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";

interface QueueItem {
  id: string;
  recruitmentId: string;
  recruitmentSlug: string;
  recruitmentTitle: string;
  organizationId: string | null;
  organizationShortName: string;
  examinationName: string;
  postId: string | null;
  postName: string | null;
  informationCategory: string;
  missingField: string;
  reason: string;
  officialSourceUrl: string | null;
  queueStatus: "PENDING_MANUAL_RESEARCH" | "SUBMITTED_FOR_REVIEW" | "APPROVED" | "REJECTED";
  submission: {
    submittedValue: string;
    sourceUrl: string;
    documentReference: string;
    publicationDate?: string;
    verificationNotes: string;
    submittedBy: string;
    submittedAt: string;
    reviewDecision?: string;
    reviewedBy?: string;
    reviewedAt?: string;
    reviewNotes?: string;
  } | null;
}

export default function AdminVerificationQueuePage() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [orgFilter, setOrgFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [submittedValue, setSubmittedValue] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [documentReference, setDocumentReference] = useState("");
  const [publicationDate, setPublicationDate] = useState("");
  const [verificationNotes, setVerificationNotes] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");

  const loadQueue = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/manual-queue");
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.error ?? "Sign in as an administrator to access the Manual Verification Queue.");
        setItems([]);
        return;
      }
      const json = await res.json();
      setError(null);
      setItems(json.items ?? []);
    } catch {
      setError("Network error while loading verification queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/manual-queue")
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          const j = await res.json().catch(() => null);
          setError(
            j?.error ?? "Sign in as an administrator to access the Manual Verification Queue."
          );
          setItems([]);
          return;
        }
        const json = await res.json();
        setError(null);
        setItems(json.items ?? []);
      })
      .catch(() => {
        if (active) setError("Network error while loading verification queue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const orgs = useMemo(
    () => Array.from(new Set(items.map((i) => i.organizationShortName).filter(Boolean))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (statusFilter !== "ALL" && i.queueStatus !== statusFilter) return false;
      if (orgFilter !== "ALL" && i.organizationShortName !== orgFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${i.organizationShortName} ${i.recruitmentTitle} ${i.postName ?? ""} ${i.missingField} ${i.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, orgFilter, search]);

  const handleSubmitManual = async (e: React.FormEvent, item: QueueItem) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    const res = await fetch("/api/admin/manual-queue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit",
        backlogId: item.id,
        submittedValue,
        sourceUrl: sourceUrl || item.officialSourceUrl || "",
        documentReference,
        publicationDate: publicationDate || undefined,
        verificationNotes,
      }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setError(json?.error ?? "Failed to submit manual verification.");
      return;
    }
    setFeedback(`Submitted "${item.missingField}" for review.`);
    setActiveId(null);
    setSubmittedValue("");
    setDocumentReference("");
    setVerificationNotes("");
    await loadQueue();
  };

  const handleReview = async (backlogId: string, decision: "approve" | "reject") => {
    setFeedback(null);
    setError(null);
    const res = await fetch("/api/admin/manual-queue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: decision,
        backlogId,
        reviewNotes: reviewNotes || (decision === "approve" ? "Verified against official document" : ""),
      }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setError(json?.error ?? "Failed to process review decision.");
      return;
    }
    setFeedback(decision === "approve" ? "Approved and recorded FieldProvenance." : "Rejected and returned to queue.");
    setReviewNotes("");
    await loadQueue();
  };

  return (
    <AdminShell
      title="Manual Research & Verification Queue"
      subtitle="Review PDF-bound facts, submit manually verified official values, and approve/reject before publication"
    >
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">
              Queue Items ({filtered.length} / {items.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#78849A] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                aria-label="Search verification queue"
                placeholder="Search recruitment, post, field..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-1.5 rounded-[10px] border border-[#E8EBF3] bg-[#F8F9FD]"
              />
            </div>

            <select
              aria-label="Filter by organisation"
              value={orgFilter}
              onChange={(e) => setOrgFilter(e.target.value)}
              className="px-3 py-1.5 rounded-[10px] border border-[#E8EBF3] bg-[#F8F9FD] font-semibold"
            >
              <option value="ALL">All Organisations</option>
              {orgs.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by queue status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-[10px] border border-[#E8EBF3] bg-[#F8F9FD] font-semibold"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_MANUAL_RESEARCH">Pending Manual Research</option>
              <option value="SUBMITTED_FOR_REVIEW">Submitted for Review</option>
              <option value="REJECTED">Rejected</option>
              <option value="APPROVED">Approved</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-[12px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs text-[#DB5262] font-semibold">
            {error}
          </div>
        )}
        {feedback && (
          <div className="p-3 rounded-[12px] bg-[#239B76]/10 border border-[#239B76]/30 text-xs text-[#239B76] font-semibold">
            {feedback}
          </div>
        )}

        {loading ? (
          <p className="text-xs text-[#78849A]">Loading manual verification queue...</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-[#78849A]">No queue items match the current filters.</p>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#142B50] text-white font-bold text-[10px]">
                        {item.organizationShortName}
                      </span>
                      <Link
                        href={`/admin/recruitments/${item.recruitmentSlug}`}
                        className="font-bold text-sm text-[#142B50] hover:underline"
                      >
                        {item.recruitmentTitle}
                      </Link>
                      {item.postName && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F0ECFF] text-[#7357D9] font-semibold">
                          Post: {item.postName}
                        </span>
                      )}
                    </div>
                    <p className="text-[#78849A] mt-1">
                      <strong>Field:</strong> {item.informationCategory} / {item.missingField} ·{" "}
                      <strong>Reason:</strong> {item.reason}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#E8EBF3] font-bold text-[#142B50]">
                      {item.queueStatus}
                    </span>
                    {item.officialSourceUrl && (
                      <a
                        href={item.officialSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#7357D9] font-semibold hover:underline"
                      >
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {item.submission && (
                  <div className="p-3 rounded-[12px] bg-white border border-[#E8EBF3] space-y-1">
                    <p>
                      <strong>Submitted Value:</strong> {item.submission.submittedValue} ·{" "}
                      <strong>Ref:</strong> {item.submission.documentReference}
                    </p>
                    <p className="text-[#78849A]">
                      <strong>Notes:</strong> {item.submission.verificationNotes}
                      {item.submission.reviewNotes ? ` | Review: ${item.submission.reviewNotes}` : ""}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(item.queueStatus === "PENDING_MANUAL_RESEARCH" ||
                    item.queueStatus === "REJECTED") && (
                    <ClayButton
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setActiveId(activeId === item.id ? null : item.id);
                        setSourceUrl(item.officialSourceUrl ?? "");
                      }}
                    >
                      {activeId === item.id ? "Cancel" : "Submit Manual Value"}
                    </ClayButton>
                  )}

                  {item.queueStatus === "SUBMITTED_FOR_REVIEW" && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Review notes / rejection reason..."
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        className="px-2.5 py-1 rounded-[8px] border border-[#E8EBF3] bg-white text-xs"
                      />
                      <ClayButton
                        size="sm"
                        variant="primary"
                        onClick={() => handleReview(item.id, "approve")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </ClayButton>
                      <ClayButton
                        size="sm"
                        variant="secondary"
                        onClick={() => handleReview(item.id, "reject")}
                      >
                        <XCircle className="h-3.5 w-3.5 text-[#DB5262]" /> Reject
                      </ClayButton>
                    </div>
                  )}
                </div>

                {activeId === item.id && (
                  <form
                    onSubmit={(e) => handleSubmitManual(e, item)}
                    className="p-3 rounded-[12px] bg-white border border-[#7357D9]/30 grid sm:grid-cols-2 gap-2.5"
                  >
                    <input
                      required
                      placeholder="Verified Value (e.g. UR 120, OBC 65, Total 250)"
                      value={submittedValue}
                      onChange={(e) => setSubmittedValue(e.target.value)}
                      className="px-3 py-1.5 rounded-[8px] border border-[#E8EBF3]"
                    />
                    <input
                      required
                      type="url"
                      placeholder="Official Source URL"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      className="px-3 py-1.5 rounded-[8px] border border-[#E8EBF3]"
                    />
                    <input
                      required
                      placeholder="Official Document / Notice Reference"
                      value={documentReference}
                      onChange={(e) => setDocumentReference(e.target.value)}
                      className="px-3 py-1.5 rounded-[8px] border border-[#E8EBF3]"
                    />
                    <input
                      type="date"
                      value={publicationDate}
                      onChange={(e) => setPublicationDate(e.target.value)}
                      className="px-3 py-1.5 rounded-[8px] border border-[#E8EBF3]"
                    />
                    <input
                      required
                      placeholder="Verification notes (page/table reference)"
                      value={verificationNotes}
                      onChange={(e) => setVerificationNotes(e.target.value)}
                      className="px-3 py-1.5 rounded-[8px] border border-[#E8EBF3] sm:col-span-2"
                    />
                    <div className="sm:col-span-2 flex justify-end">
                      <ClayButton type="submit" size="sm" variant="primary">
                        Submit for Review
                      </ClayButton>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </AdminShell>
  );
}
