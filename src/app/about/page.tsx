import React from "react";
import Link from "next/link";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { ExamProfileLogo } from "@/components/ui/ExamProfileLogo";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#EAEEF9] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/">
          <ExamProfileLogo size="sm" />
        </Link>
        <ClayCard className="p-6 sm:p-8 bg-white space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#142B50]">
            About ExamProfile
          </h1>
          <p className="text-sm text-[#78849A] leading-relaxed">
            ExamProfile is an Indian Government Jobs Intelligence Platform designed to help
            aspirants organize their personal, educational, and skill credentials once and evaluate
            eligibility against structured recruitment rules with transparent data provenance.
          </p>
          <div className="flex gap-3 pt-2">
            <Link href="/register">
              <ClayButton variant="primary" size="sm">Create Free Account</ClayButton>
            </Link>
            <Link href="/jobs">
              <ClayButton variant="secondary" size="sm">Explore Public Catalog</ClayButton>
            </Link>
          </div>
        </ClayCard>
      </div>
    </main>
  );
}
