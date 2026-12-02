"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Columns3 } from "lucide-react";
import { ClayButton, ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { PostCutoff, Recruitment, RecruitmentPost } from "@/types/examprofile";

export function PostComparisonAndList({ recruitment }: { recruitment: Recruitment }) {
  const [posts, setPosts] = useState<RecruitmentPost[]>([]);
  const [postCutoffs, setPostCutoffs] = useState<PostCutoff[]>([]);
  const [loading, setLoading] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/v1/recruitments/${encodeURIComponent(recruitment.id)}/posts`)
      .then((res) => res.json())
      .then((json: { data?: RecruitmentPost[]; postCutoffs?: PostCutoff[] }) => {
        if (cancelled) return;
        const list = json.data ?? [];
        setPosts(list);
        setPostCutoffs(json.postCutoffs ?? []);
        setCompareIds(list.slice(0, 2).map((p) => p.id));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [recruitment.id]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const comparedPosts = posts.filter((p) => compareIds.includes(p.id));

  return (
    <div className="space-y-5">
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#142B50]">
              Notified Posts & Salary Intelligence ({loading ? "..." : posts.length})
            </h2>
            <p className="text-xs text-[#78849A]">
              Select up to 3 posts to compare, or open any post for its full career, allowance, and
              cutoff profile.
            </p>
          </div>
          <Link href={`/my-jobs/preferences?rec=${recruitment.id}`}>
            <ClayButton variant="secondary" size="sm">
              Open Post Preference Manager →
            </ClayButton>
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {posts.map((post) => {
            const selected = compareIds.includes(post.id);
            return (
              <div
                key={post.id}
                className="p-4 rounded-[18px] bg-[#F8F9FD] border border-[#E8EBF3] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/jobs/${recruitment.slug}/posts/${post.slug}`}
                        className="text-base font-bold text-[#142B50] hover:text-[#7357D9] transition"
                      >
                        {post.postName}
                      </Link>
                      <p className="text-xs text-[#78849A]">
                        {post.department} · {post.ministry}
                      </p>
                    </div>
                    <VerificationBadge status={post.salary.verificationStatus} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-white p-3 rounded-[14px] border border-[#E8EBF3]">
                    <div>
                      <span className="text-[#78849A] block">Pay Level</span>
                      <span className="font-bold text-[#142B50]">
                        {post.salary.payLevel.split(" ")[0]} {post.salary.payLevel.split(" ")[1]}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#78849A] block">In-Hand (Est.)</span>
                      <span className="font-bold text-[#239B76]">
                        ₹{post.salary.inHandSalaryEstimate.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#78849A] block">Vacancies</span>
                      <span className="font-bold text-[#142B50]">
                        {post.vacancy.total !== null
                          ? post.vacancy.total.toLocaleString("en-IN")
                          : "Not Available"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E8EBF3]">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#142B50] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleCompare(post.id)}
                      className="accent-[#7357D9]"
                    />
                    Compare
                  </label>
                  <Link
                    href={`/jobs/${recruitment.slug}/posts/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7357D9] hover:underline"
                  >
                    Full Post Profile <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </ClayCard>

      {/* Multi-Post Comparison Table */}
      {comparedPosts.length >= 2 && (
        <ClayCard className="overflow-x-auto space-y-3">
          <div className="flex items-center gap-2">
            <Columns3 className="h-4.5 w-4.5 text-[#7357D9]" />
            <h3 className="text-base font-bold text-[#142B50]">
              Side-by-Side Post Comparison ({comparedPosts.length} selected)
            </h3>
          </div>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
                <th className="pb-2.5 pr-4">Attribute</th>
                {comparedPosts.map((p) => (
                  <th key={p.id} className="pb-2.5 px-3 text-[#142B50]">
                    {p.postName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              <tr>
                <td className="py-2.5 pr-4 text-[#78849A]">Department / Ministry</td>
                {comparedPosts.map((p) => (
                  <td key={p.id} className="py-2.5 px-3 font-medium">
                    {p.department}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#78849A]">Pay Level & Basic</td>
                {comparedPosts.map((p) => (
                  <td key={p.id} className="py-2.5 px-3">
                    {p.salary.payLevel} (Basic ₹{p.salary.basicPay.toLocaleString("en-IN")})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#78849A]">Gross / In-Hand (Est.)</td>
                {comparedPosts.map((p) => (
                  <td key={p.id} className="py-2.5 px-3 font-semibold text-[#239B76]">
                    ₹{p.salary.grossSalaryEstimate.toLocaleString("en-IN")} / ₹
                    {p.salary.inHandSalaryEstimate.toLocaleString("en-IN")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#78849A]">Age Criteria</td>
                {comparedPosts.map((p) => (
                  <td key={p.id} className="py-2.5 px-3">
                    {p.eligibility.minAge}–{p.eligibility.maxAge} yrs
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#78849A]">Total Vacancies</td>
                {comparedPosts.map((p) => (
                  <td key={p.id} className="py-2.5 px-3 font-bold">
                    {p.vacancy.total !== null
                      ? p.vacancy.total.toLocaleString("en-IN")
                      : "Not Available"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#78849A]">Posting Locations</td>
                {comparedPosts.map((p) => (
                  <td key={p.id} className="py-2.5 px-3 text-xs">
                    {p.postingLocations}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#78849A]">UR Post-Allocation Cutoff</td>
                {comparedPosts.map((p) => {
                  const cut = postCutoffs.find(
                    (c) => c.postId === p.id && c.category === "UR"
                  );
                  return (
                    <td key={p.id} className="py-2.5 px-3 font-semibold text-[#7357D9]">
                      {cut
                        ? cut.cutoffValue !== null
                          ? `${cut.cutoffValue} / ${cut.maxMarks} (${cut.year})`
                          : "Not Available"
                        : "Not Available"}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </ClayCard>
      )}
    </div>
  );
}
