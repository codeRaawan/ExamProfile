"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, FileUp, Layers, Play } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { generateDrpeTemplate } from "@/features/recruitment-profile/lib/legacyAdapter";

type SimpleImportMode = "UPDATE" | "UPDATE_TAB" | "ADD_TAB";

interface RecruitmentOption {
  id: string;
  title: string;
  slug: string;
  year: number;
  examination: { shortName: string; organization: { shortName: string } };
}

interface DiffSummary {
  addedTabs: string[];
  updatedTabs: string[];
  removedTabs: string[];
  totalTabsAfter: number;
  totalSectionsAfter: number;
}

function StudioImportManagerContent() {
  const searchParams = useSearchParams();
  const initialCycle = searchParams.get("cycle") ?? "";

  const [recruitments, setRecruitments] = useState<RecruitmentOption[]>([]);
  const [recruitmentId, setRecruitmentId] = useState(initialCycle);
  const [mode, setMode] = useState<SimpleImportMode>("ADD_TAB");
  const [targetTabId, setTargetTabId] = useState("vacancies");
  const [rawJson, setRawJson] = useState(() =>
    JSON.stringify(generateDrpeTemplate("custom_tab", { recruitmentId: initialCycle || "rec-ssc-cgl-2026", title: "Custom Tab" }), null, 2)
  );
  const [diff, setDiff] = useState<DiffSummary | null>(null);
  const [errors, setErrors] = useState<Array<{ path: string; message: string }>>([]);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/recruitments")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        const items: RecruitmentOption[] = data.items ?? [];
        if (!active) return;
        setRecruitments(items);
        if (!recruitmentId && items[0]) {
          setRecruitmentId(items[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [recruitmentId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawJson(text);
    setDiff(null);
    setErrors([]);
  };

  const runImport = async (dryRun: boolean) => {
    setBusy(true);
    setErrors([]);
    setResultMsg(null);
    if (dryRun) setDiff(null);

    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(rawJson);
    } catch (err) {
      setErrors([{ path: "$", message: err instanceof Error ? err.message : "Invalid JSON syntax" }]);
      setBusy(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/drpe/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recruitmentId,
          mode,
          payload: parsedPayload,
          targetTabId: mode === "UPDATE_TAB" ? targetTabId : undefined,
          dryRun,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrors(data.errors ?? [{ path: "$", message: data.error ?? "Import failed." }]);
        return;
      }
      setDiff(data.diff ?? null);
      if (!dryRun) {
        setResultMsg(
          `Saved to PostgreSQL (v${data.version?.versionNumber ?? "?"}, ImportJob ${data.importJobId}).`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudioShell
      title="JSON Import Manager"
      subtitle="Simple 3-mode PostgreSQL import: Complete Profile · Update Existing Tab · Add New Tab"
    >
      <div className="grid lg:grid-cols-12 gap-5">
        <ClayCard className="lg:col-span-7 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-[#142B50]">1. Select Recruitment</span>
              <select
                value={recruitmentId}
                onChange={(e) => setRecruitmentId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                {recruitments.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.examination.organization.shortName} · {r.examination.shortName} — {r.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-[#142B50]">2. Select Import Mode</span>
              <select
                value={mode}
                onChange={(e) => {
                  const m = e.target.value as SimpleImportMode;
                  setMode(m);
                  setDiff(null);
                  setErrors([]);
                  if (m === "UPDATE") {
                    setRawJson(
                      JSON.stringify(
                        generateDrpeTemplate("complete_profile", {
                          recruitmentId: recruitmentId || "rec-ssc-cgl-2026",
                          title: "Complete Profile",
                        }),
                        null,
                        2
                      )
                    );
                  } else {
                    setRawJson(
                      JSON.stringify(
                        generateDrpeTemplate("custom_tab", {
                          recruitmentId: recruitmentId || "rec-ssc-cgl-2026",
                          title: "Custom Tab",
                        }),
                        null,
                        2
                      )
                    );
                  }
                }}
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              >
                <option value="UPDATE">Mode 1: Complete Profile</option>
                <option value="UPDATE_TAB">Mode 2: Update Existing Tab</option>
                <option value="ADD_TAB">Mode 3: Add New Tab</option>
              </select>
            </label>
          </div>

          {mode === "UPDATE_TAB" && (
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#142B50]">Target Tab ID (unrelated tabs remain untouched)</span>
              <input
                value={targetTabId}
                onChange={(e) => setTargetTabId(e.target.value)}
                placeholder="e.g. vacancies, cutoffs, eligibility"
                className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </label>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] font-bold text-[#142B50] cursor-pointer">
              <FileUp className="h-3.5 w-3.5 text-[#7357D9]" />
              <span>Upload .json File</span>
              <input type="file" accept=".json" onChange={(e) => void handleFileUpload(e)} className="hidden" />
            </label>
            <div className="flex gap-2">
              <ClayButton type="button" size="sm" variant="secondary" disabled={busy} onClick={() => void runImport(true)}>
                <Play className="h-3.5 w-3.5" /> Validate &amp; Preview Diff
              </ClayButton>
              <ClayButton type="button" size="sm" disabled={busy || !diff} onClick={() => void runImport(false)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Import
              </ClayButton>
            </div>
          </div>

          <textarea
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
              setDiff(null);
            }}
            rows={16}
            spellCheck={false}
            className="w-full p-3 font-mono text-[11px] bg-[#0C1C35] text-[#F3F5FA] rounded-[14px]"
          />
        </ClayCard>

        <ClayCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#7357D9]" />
            <h2 className="text-base font-extrabold text-[#142B50]">Change Summary &amp; Result</h2>
          </div>

          {errors.length > 0 && (
            <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 space-y-1 text-xs text-[#DB5262]">
              {errors.map((e, idx) => (
                <p key={idx} className="font-mono">
                  {e.path}: {e.message}
                </p>
              ))}
            </div>
          )}

          {diff ? (
            <div className="p-4 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2 text-xs">
              <p className="font-bold text-[#239B76]">Validation Passed — Ready to Confirm</p>
              <p>Tabs Added: {diff.addedTabs.length ? diff.addedTabs.join(", ") : "None"}</p>
              <p>Tabs Updated: {diff.updatedTabs.length ? diff.updatedTabs.join(", ") : "None"}</p>
              <p>Total Tabs After Import: {diff.totalTabsAfter}</p>
              <p>Total Sections After Import: {diff.totalSectionsAfter}</p>
            </div>
          ) : (
            <p className="text-xs text-[#78849A]">
              Click &ldquo;Validate &amp; Preview Diff&rdquo; before confirming import to PostgreSQL.
            </p>
          )}

          {resultMsg && (
            <div className="p-4 rounded-[16px] bg-[#239B76]/10 border border-[#239B76]/30 space-y-2 text-xs text-[#239B76]">
              <p className="font-bold">{resultMsg}</p>
              <Link href={`/admin/studio?cycle=${encodeURIComponent(recruitmentId)}`}>
                <ClayButton size="sm">Open in Studio to Preview &amp; Publish →</ClayButton>
              </Link>
            </div>
          )}
        </ClayCard>
      </div>
    </StudioShell>
  );
}

export default function StudioImportManagerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-[#78849A]">Loading Import Manager...</div>}>
      <StudioImportManagerContent />
    </Suspense>
  );
}
