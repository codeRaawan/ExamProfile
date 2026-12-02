"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Save,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { PostCutoff, RecruitmentPost } from "@/types/examprofile";

function PreferenceManagerContent() {
  const searchParams = useSearchParams();
  const { recruitments, postPreferences, savePostPreferenceDraft, submitPostPreferences } =
    useExamProfile();

  const multiPostRecs = recruitments;

  const initialRecId =
    searchParams.get("rec") && multiPostRecs.some((r) => r.id === searchParams.get("rec"))
      ? (searchParams.get("rec") as string)
      : multiPostRecs[0]?.id ?? "";

  const [selectedRecId, setSelectedRecId] = useState(initialRecId);
  const selectedRec = recruitments.find((r) => r.id === selectedRecId) ?? recruitments[0];
  const [posts, setPosts] = useState<RecruitmentPost[]>([]);
  const [postCutoffs, setPostCutoffs] = useState<PostCutoff[]>([]);

  const existingPref = postPreferences.find((p) => p.recruitmentId === selectedRecId);
  const [rankedIds, setRankedIds] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [confirmOfficial, setConfirmOfficial] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedRecId) return;
    let cancelled = false;
    fetch(`/api/v1/recruitments/${encodeURIComponent(selectedRecId)}/posts`)
      .then((res) => res.json())
      .then((json: { data?: RecruitmentPost[]; postCutoffs?: PostCutoff[] }) => {
        if (cancelled) return;
        const list = json.data ?? [];
        setPosts(list);
        setPostCutoffs(json.postCutoffs ?? []);
        const saved = postPreferences.find((p) => p.recruitmentId === selectedRecId);
        setRankedIds(saved ? saved.rankedPostIds : list.map((p) => p.id));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedRecId, postPreferences]);

  const handleSelectRec = (nextId: string) => {
    setSelectedRecId(nextId);
    setConfirmOfficial(false);
    setFeedback(null);
  };

  const orderedPosts = rankedIds
    .map((id) => posts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= orderedPosts.length) return;
    const next = [...orderedPosts.map((p) => p.id)];
    const [removed] = next.splice(from, 1);
    next.splice(to, 0, removed);
    setRankedIds(next);
  };

  const handleSaveDraft = () => {
    savePostPreferenceDraft(selectedRecId, orderedPosts.map((p) => p.id));
    setFeedback("Preference order saved as Personal Draft.");
    setTimeout(() => setFeedback(null), 2500);
  };

  const handleConfirmOfficial = () => {
    if (!confirmOfficial) return;
    submitPostPreferences(selectedRecId, orderedPosts.map((p) => p.id));
    setFeedback("Preferences marked as Officially Submitted.");
    setTimeout(() => setFeedback(null), 2500);
  };

  return (
    <AppShell
      title="Post Preference Manager"
      subtitle="Rank multi-post allocations, compare salary & cutoffs, and separate drafts from official submission"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/my-jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#78849A] hover:text-[#142B50]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Jobs
        </Link>

        <select
          aria-label="Select recruitment for post preferences"
          value={selectedRecId}
          onChange={(e) => handleSelectRec(e.target.value)}
          className="px-3.5 py-2.5 text-sm font-semibold bg-white border border-[#E8EBF3] rounded-[14px]"
        >
          {multiPostRecs.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
      </div>

      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#142B50]">
              {selectedRec?.title} — Drag & Drop Post Ranking
            </h2>
            <p className="text-xs text-[#78849A]">
              Status:{" "}
              <strong
                className={
                  existingPref?.status === "OFFICIALLY_SUBMITTED"
                    ? "text-[#239B76]"
                    : "text-[#7357D9]"
                }
              >
                {existingPref?.status === "OFFICIALLY_SUBMITTED"
                  ? `Officially Submitted (${existingPref.confirmedAt?.slice(0, 10)})`
                  : "Personal Draft (Not officially submitted)"}
              </strong>
            </p>
          </div>

          <ClayButton type="button" variant="secondary" size="sm" onClick={handleSaveDraft}>
            <Save className="h-3.5 w-3.5" /> Save Preference Draft
          </ClayButton>
        </div>

        {feedback && (
          <div className="p-3 rounded-[14px] bg-[#239B76]/12 text-[#239B76] text-xs font-semibold">
            {feedback}
          </div>
        )}

        <div className="space-y-2.5">
          {orderedPosts.map((post, idx) => {
            const urCutoff = postCutoffs.find(
              (c) => c.postId === post.id && c.category === "UR"
            );
            return (
              <div
                key={post.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    moveItem(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical className="h-4 w-4 text-[#78849A] shrink-0" />
                  <span className="h-7 w-7 rounded-full bg-[#142B50] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/jobs/${selectedRec?.slug}/posts/${post.slug}`}
                      className="text-sm font-bold text-[#142B50] hover:text-[#7357D9] truncate block"
                    >
                      {post.postName}
                    </Link>
                    <p className="text-xs text-[#78849A]">
                      {post.department} · Est. In-Hand ₹
                      {post.salary.inHandSalaryEstimate.toLocaleString("en-IN")} · Vacancies:{" "}
                      {post.vacancy.total ?? "Not Available"} · UR Cutoff:{" "}
                      {urCutoff?.cutoffValue ?? "Not Available"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, idx - 1)}
                    aria-label={`Move ${post.postName} up`}
                    className="p-2 rounded-[10px] bg-white border border-[#E8EBF3] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedPosts.length - 1}
                    onClick={() => moveItem(idx, idx + 1)}
                    aria-label={`Move ${post.postName} down`}
                    className="p-2 rounded-[10px] bg-white border border-[#E8EBF3] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Official Submission Confirmation */}
        <div className="p-4 rounded-[18px] bg-[#F0ECFF]/60 border border-[#7357D9]/25 space-y-3">
          <label className="flex items-start gap-2.5 text-xs font-semibold text-[#142B50] cursor-pointer">
            <input
              type="checkbox"
              checked={confirmOfficial}
              onChange={(e) => setConfirmOfficial(e.target.checked)}
              className="mt-0.5 accent-[#7357D9]"
            />
            <span>
              I confirm that I have officially submitted this exact post preference order on the
              conducting agency&apos;s portal.
            </span>
          </label>
          <ClayButton
            type="button"
            variant="primary"
            size="sm"
            disabled={!confirmOfficial}
            onClick={handleConfirmOfficial}
          >
            <CheckCircle2 className="h-4 w-4" /> Mark Preferences as Officially Submitted
          </ClayButton>
        </div>
      </ClayCard>
    </AppShell>
  );
}

export default function PostPreferencesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading preferences...</div>}>
      <PreferenceManagerContent />
    </Suspense>
  );
}
