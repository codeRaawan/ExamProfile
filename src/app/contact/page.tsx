import React from "react";
import Link from "next/link";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { ExamProfileLogo } from "@/components/ui/ExamProfileLogo";

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#EAEEF9] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/">
          <ExamProfileLogo size="sm" />
        </Link>
        <ClayCard className="p-6 sm:p-8 bg-white space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#142B50]">
            Contact &amp; Support
          </h1>
          <p className="text-sm text-[#78849A] leading-relaxed">
            For recruitment notification verification queries or account support, always cross-check
            official government portals listed in each recruitment&apos;s Official Sources tab.
            Registered candidates can manage account and privacy preferences from their workspace.
          </p>
          <Link href="/">
            <ClayButton variant="secondary" size="sm">Back to Home</ClayButton>
          </Link>
        </ClayCard>
      </div>
    </main>
  );
}
