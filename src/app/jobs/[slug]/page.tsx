import React, { Suspense } from "react";
import type { Metadata } from "next";
import { RecruitmentDetailClient } from "@/components/jobs/RecruitmentDetailClient";
import { findRecruitmentBySlug } from "@/lib/db/repositories/recruitments";
import { getAppBaseUrl } from "@/lib/env";
import {
  buildBreadcrumbJsonLd,
  buildJobPostingJsonLd,
  buildRecruitmentMetadata,
  isIndexableRecruitment,
  safeSerializeJsonLd,
} from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const baseUrl = getAppBaseUrl();
  try {
    const rec = await findRecruitmentBySlug(slug);
    return buildRecruitmentMetadata(rec, baseUrl);
  } catch {
    return buildRecruitmentMetadata(null, baseUrl);
  }
}

async function RecruitmentSlugResolver({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const baseUrl = getAppBaseUrl();
  let rec = null;
  try {
    rec = await findRecruitmentBySlug(slug);
  } catch {
    rec = null;
  }

  const indexable = isIndexableRecruitment(rec);
  const breadcrumbJsonLd = indexable && rec
    ? buildBreadcrumbJsonLd([
        { name: "Home", url: `${baseUrl}/` },
        { name: "Jobs", url: `${baseUrl}/jobs` },
        { name: rec.title, url: `${baseUrl}/jobs/${encodeURIComponent(rec.slug)}` },
      ])
    : null;
  const jobPostingJsonLd = buildJobPostingJsonLd(rec, baseUrl);

  return (
    <>
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeSerializeJsonLd(breadcrumbJsonLd) }}
        />
      )}
      {jobPostingJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeSerializeJsonLd(jobPostingJsonLd) }}
        />
      )}
      <RecruitmentDetailClient slug={slug} />
    </>
  );
}

export default function RecruitmentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F3F5FA] text-sm text-[#78849A]">
          Loading recruitment profile...
        </div>
      }
    >
      <RecruitmentSlugResolver params={params} />
    </Suspense>
  );
}
