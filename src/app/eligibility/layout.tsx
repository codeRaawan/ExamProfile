import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function EligibilityLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/eligibility">{children}</CandidateAuthGate>;
}
