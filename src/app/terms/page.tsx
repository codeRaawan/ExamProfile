import React from "react";
import Link from "next/link";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { ExamProfileLogo } from "@/components/ui/ExamProfileLogo";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#EAEEF9] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/">
          <ExamProfileLogo size="sm" />
        </Link>
        <ClayCard className="p-6 sm:p-8 bg-white space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#142B50]">
            Terms and Conditions
          </h1>
          <p className="text-sm text-[#78849A] leading-relaxed">
            ExamProfile provides structured recruitment intelligence and deterministic eligibility
            checks for informational guidance. Official government notifications published by the
            respective recruiting commissions remain the sole authoritative source.
          </p>
          <Link href="/">
            <ClayButton variant="secondary" size="sm">Back to Home</ClayButton>
          </Link>
        </ClayCard>
      </div>
    </main>
  );
}
