"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Briefcase, CheckCircle2, IndianRupee, MapPin, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { PostCutoff, RecruitmentPost } from "@/types/examprofile";

function PostProfileContent({ slug, postSlug }: { slug: string; postSlug: string }) {
  const { recruitments } = useExamProfile();
  const recruitment = recruitments.find((r) => r.slug === slug);
  const [posts, setPosts] = useState<RecruitmentPost[]>([]);
  const [allPostCutoffs, setAllPostCutoffs] = useState<PostCutoff[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!recruitment) return;
    let cancelled = false;
    fetch(`/api/v1/recruitments/${encodeURIComponent(recruitment.id)}/posts`)
      .then((res) => res.json())
      .then((json: { data?: RecruitmentPost[]; postCutoffs?: PostCutoff[] }) => {
        if (cancelled) return;
        setPosts(json.data ?? []);
        setAllPostCutoffs(json.postCutoffs ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [recruitment]);

  if (!recruitment) {
    return (
      <AppShell title="Post Not Found">
        <ClayCard className="p-8 text-center">
          <p className="text-sm text-[#78849A]">Recruitment cycle not found.</p>
          <Link href="/jobs" className="mt-3 inline-block">
            <ClayButton variant="primary" size="sm">Back to Jobs</ClayButton>
          </Link>
        </ClayCard>
      </AppShell>
    );
  }

  if (loading) {
    return (
      <AppShell title="Loading Post Profile...">
        <ClayCard className="p-8 text-center text-sm text-[#78849A]">
          Loading PostgreSQL post profile...
        </ClayCard>
      </AppShell>
    );
  }

  const post = posts.find((p) => p.slug === postSlug);

  if (!post) {
    return (
      <AppShell title="Post Not Found">
        <ClayCard className="p-8 text-center space-y-3">
          <p className="text-sm text-[#78849A]">Post profile not found under {recruitment.title}.</p>
          <Link href={`/jobs/${recruitment.slug}`}>
            <ClayButton variant="primary" size="sm">Back to Recruitment</ClayButton>
          </Link>
        </ClayCard>
      </AppShell>
    );
  }

  const postCutoffs = allPostCutoffs.filter((c) => c.postId === post.id);
  const fmtVac = (val: number | null) => (val === null ? "Not Available" : val.toLocaleString("en-IN"));

  return (
    <AppShell
      title={post.postName}
      subtitle={`${post.department} · ${post.ministry}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/jobs/${recruitment.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#78849A] hover:text-[#142B50]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to {recruitment.title}
        </Link>
        <VerificationBadge status={post.salary.verificationStatus} />
      </div>

      {/* Overview & Responsibilities */}
      <div className="grid lg:grid-cols-12 gap-5">
        <ClayCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Role & Career Profile</h2>
          </div>
          <p className="text-sm text-[#17243A] leading-relaxed">{post.responsibilities}</p>
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-start gap-2.5 text-xs">
            <MapPin className="h-4 w-4 text-[#7357D9] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#142B50] block">Posting Locations</span>
              <span className="text-[#78849A]">{post.postingLocations}</span>
            </div>
          </div>
        </ClayCard>

        <ClayCard className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-[#239B76]" />
            <h2 className="text-base font-bold text-[#142B50]">Promotion Hierarchy</h2>
          </div>
          <ol className="space-y-2 text-sm">
            {post.promotionHierarchy.map((step, idx) => (
              <li
                key={step}
                className="flex items-center gap-2.5 p-2.5 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <span className="h-6 w-6 rounded-full bg-[#142B50] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="font-medium text-[#142B50]">{step}</span>
              </li>
            ))}
          </ol>
        </ClayCard>
      </div>

      {/* Salary Breakdown */}
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-4.5 w-4.5 text-[#239B76]" />
            <h2 className="text-base font-bold text-[#142B50]">
              Compensation & Deductions ({post.salary.isEstimate ? "Estimated" : "Official"})
            </h2>
          </div>
          <span className="text-xs text-[#78849A]">Source: {post.salary.source}</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-xs text-[#78849A] block">Pay Level</span>
            <span className="font-bold text-[#142B50]">{post.salary.payLevel}</span>
          </div>
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-xs text-[#78849A] block">Basic Pay</span>
            <span className="font-bold text-[#142B50]">
              ₹{post.salary.basicPay.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-xs text-[#78849A] block">Gross Salary (Est.)</span>
            <span className="font-bold text-[#142B50]">
              ₹{post.salary.grossSalaryEstimate.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="p-3.5 rounded-[16px] bg-[#239B76]/10 border border-[#239B76]/25">
            <span className="text-xs text-[#239B76] font-semibold block">In-Hand (Est.)</span>
            <span className="text-lg font-bold text-[#239B76]">
              ₹{post.salary.inHandSalaryEstimate.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <strong className="text-[#142B50]">Allowances:</strong> {post.salary.allowances}
          </div>
          <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <strong className="text-[#142B50]">Deductions:</strong> {post.salary.deductions}
          </div>
        </div>
      </ClayCard>

      {/* Vacancies + Eligibility */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-3">
          <h2 className="text-base font-bold text-[#142B50]">Category-Wise Vacancies</h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              ["UR", post.vacancy.ur],
              ["OBC", post.vacancy.obc],
              ["EWS", post.vacancy.ews],
              ["SC", post.vacancy.sc],
              ["ST", post.vacancy.st],
              ["PwBD", post.vacancy.pwbd],
              ["Total", post.vacancy.total],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
              >
                <span className="text-[#78849A] block">{String(label)}</span>
                <span className="font-bold text-[#142B50]">{fmtVac(val as number | null)}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#78849A]">Source: {post.vacancy.source}</p>
        </ClayCard>

        <ClayCard className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Post-Specific Eligibility</h2>
          </div>
          <div className="text-xs space-y-2">
            <p>
              <strong>Age Limit:</strong> {post.eligibility.minAge}–{post.eligibility.maxAge} yrs
              (as on {post.eligibility.ageReferenceDate})
            </p>
            <p>
              <strong>Qualification:</strong> {post.eligibility.qualification}
            </p>
            {post.eligibility.physicalStandards && (
              <p className="p-2.5 rounded-[12px] bg-[#F0ECFF]/60 text-[#142B50]">
                <strong>Physical Standards:</strong> {post.eligibility.physicalStandards}
              </p>
            )}
            <ul className="list-disc pl-5 text-[#78849A] space-y-1">
              {post.eligibility.postSpecificNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        </ClayCard>
      </div>

      {/* Post-Specific Cutoffs */}
      <ClayCard className="space-y-3 overflow-x-auto">
        <h2 className="text-base font-bold text-[#142B50]">
          Historical Post-Allocation Cutoffs
        </h2>
        {postCutoffs.length === 0 ? (
          <p className="text-xs text-[#78849A]">
            No separate post-allocation cutoff records available for this post yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-2">Year</th>
                <th className="pb-2">Stage</th>
                <th className="pb-2">Category</th>
                <th className="pb-2 text-right">Cutoff</th>
                <th className="pb-2 pl-4">Methodology & Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {postCutoffs.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 font-bold">{c.year}</td>
                  <td className="py-2.5">{c.stage}</td>
                  <td className="py-2.5 font-semibold text-[#7357D9]">{c.category}</td>
                  <td className="py-2.5 text-right font-bold">
                    {c.cutoffValue !== null
                      ? `${c.cutoffValue} / ${c.maxMarks}`
                      : "Not Available"}
                  </td>
                  <td className="py-2.5 pl-4 text-xs text-[#78849A]">
                    {c.methodology} ({c.officialSource})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ClayCard>
    </AppShell>
  );
}

function PostProfileResolver({
  params,
}: {
  params: Promise<{ slug: string; postSlug: string }>;
}) {
  const resolved = use(params);
  return <PostProfileContent slug={resolved.slug} postSlug={resolved.postSlug} />;
}

export default function PostProfilePage({
  params,
}: {
  params: Promise<{ slug: string; postSlug: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78849A]">Loading post profile...</div>}>
      <PostProfileResolver params={params} />
    </Suspense>
  );
}
