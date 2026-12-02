import React, { Suspense } from "react";
import { RecruitmentDetailClient } from "@/components/jobs/RecruitmentDetailClient";

async function RecruitmentSlugResolver({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <RecruitmentDetailClient slug={slug} />;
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
