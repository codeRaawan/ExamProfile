"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, ExternalLink, FileWarning } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { VerificationStatus } from "@/types/examprofile";

interface SourceRow {
  id: string;
  recruitmentId: string;
  title: string;
  url: string;
  classification: string;
  sourceOrganization: string | null;
  lastVerifiedDate: string;
  freshnessStatus: string;
  status: VerificationStatus;
  recruitment?: { title: string };
  _count?: { provenanceEntries: number };
}

interface ProvenanceRow {
  id: string;
  entityType: string;
  entityId: string;
  fieldIdentifier: string;
  currentValue: string;
  supersededValue: string | null;
  verificationStatus: string;
  freshnessStatus: string;
  isConflict: boolean;
  source: { title: string; url: string };
}

interface BacklogRow {
  id: string;
  recruitmentId: string;
  postId: string | null;
  informationCategory: string;
  missingField: string;
  reason: string;
  officialSourceUrl: string | null;
  status: string;
}

export default function AdminSourcesPage() {
  const [tab, setTab] = useState<"sources" | "provenance" | "conflicts" | "stale" | "backlog">("sources");
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [provenance, setProvenance] = useState<ProvenanceRow[]>([]);
  const [conflicts, setConflicts] = useState<ProvenanceRow[]>([]);
  const [staleItems, setStaleItems] = useState<ProvenanceRow[]>([]);
  const [backlog, setBacklog] = useState<BacklogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/sources");
      if (!res.ok) throw new Error((await res.json())?.error ?? "Unauthorized or failed to load");
      const json = await res.json();
      setSources(json.sources ?? []);
      setProvenance(json.provenance ?? []);
      setConflicts(json.conflicts ?? []);
      setStaleItems(json.staleItems ?? []);
      setBacklog(json.backlog ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/sources")
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json())?.error ?? "Unauthorized or failed to load");
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        setSources(json.sources ?? []);
        setProvenance(json.provenance ?? []);
        setConflicts(json.conflicts ?? []);
        setStaleItems(json.staleItems ?? []);
        setBacklog(json.backlog ?? []);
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
  }, []);

  const toggleVerifySource = async (src: SourceRow) => {
    const nextStatus = src.status === "VERIFIED" ? "UNVERIFIED" : "VERIFIED";
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_source", sourceId: src.id, status: nextStatus }),
    });
    if (res.ok) await refreshData();
  };

  return (
    <AdminShell title="Admin · Official Sources & Provenance">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["sources", `Sources (${sources.length})`],
              ["provenance", `Field Provenance (${provenance.length})`],
              ["conflicts", `Conflicts (${conflicts.length})`],
              ["stale", `Stale / Review Due (${staleItems.length})`],
              ["backlog", `Research Backlog (${backlog.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 rounded-[12px] text-xs font-semibold transition ${
                tab === key
                  ? "bg-[#7357D9] text-white"
                  : "bg-white text-[#4A5568] border border-[#E8EBF3]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <ClayCard className="p-4 text-sm text-[#DB5262] border border-[#DB5262]/30">
            {error}
          </ClayCard>
        )}

        <ClayCard className="overflow-x-auto">
          {loading ? (
            <p className="text-xs text-[#78849A] py-6 text-center">Loading PostgreSQL provenance registry...</p>
          ) : tab === "sources" ? (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                  <th className="pb-3">Recruitment & Source</th>
                  <th className="pb-3">Classification</th>
                  <th className="pb-3">Facts</th>
                  <th className="pb-3">Freshness</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EBF3]">
                {sources.map((src) => (
                  <tr key={src.id}>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-[#142B50]">{src.recruitment?.title ?? src.recruitmentId}</p>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#7357D9] inline-flex items-center gap-1 hover:underline"
                      >
                        {src.title} <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="py-3 text-xs text-[#4A5568]">{src.classification}</td>
                    <td className="py-3 text-xs font-semibold text-[#142B50]">
                      {src._count?.provenanceEntries ?? 0}
                    </td>
                    <td className="py-3 text-xs text-[#78849A]">{src.freshnessStatus}</td>
                    <td className="py-3">
                      <VerificationBadge status={src.status} />
                    </td>
                    <td className="py-3 text-right">
                      <ClayButton
                        variant={src.status === "VERIFIED" ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => toggleVerifySource(src)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {src.status === "VERIFIED" ? "Mark Unverified" : "Verify Source"}
                      </ClayButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === "backlog" ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8EBF3] text-[#78849A]">
                  <th className="pb-2">Recruitment / Post</th>
                  <th className="pb-2">Category</th>
                  <th className="pb-2">Reason</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EBF3]">
                {backlog.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#142B50]">
                      {b.recruitmentId}
                      {b.postId ? ` / ${b.postId}` : ""}
                    </td>
                    <td className="py-2.5 pr-3">{b.informationCategory}</td>
                    <td className="py-2.5 pr-3 text-[#78849A]">{b.reason}</td>
                    <td className="py-2.5 font-semibold text-[#7357D9]">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8EBF3] text-[#78849A]">
                  <th className="pb-2">Entity & Field</th>
                  <th className="pb-2">Value</th>
                  <th className="pb-2">Source</th>
                  <th className="pb-2">Freshness</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EBF3]">
                {(tab === "conflicts" ? conflicts : tab === "stale" ? staleItems : provenance).map(
                  (p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#142B50]">
                        {p.entityType}:{p.entityId}.{p.fieldIdentifier}
                      </td>
                      <td className="py-2.5 pr-3 text-[#142B50] max-w-xs truncate">
                        {p.currentValue}
                      </td>
                      <td className="py-2.5 pr-3 text-[#7357D9]">{p.source.title}</td>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {p.freshnessStatus}
                        </span>
                      </td>
                      <td className="py-2.5 font-semibold">
                        {p.isConflict ? (
                          <span className="inline-flex items-center gap-1 text-[#DB5262]">
                            <AlertTriangle className="h-3 w-3" /> CONFLICTING
                          </span>
                        ) : p.verificationStatus === "PENDING_RESEARCH" ? (
                          <span className="inline-flex items-center gap-1 text-[#E6A23C]">
                            <FileWarning className="h-3 w-3" /> {p.verificationStatus}
                          </span>
                        ) : (
                          p.verificationStatus
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          )}
        </ClayCard>
      </div>
    </AdminShell>
  );
}
