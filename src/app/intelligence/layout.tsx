import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function IntelligenceLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/intelligence">{children}</CandidateAuthGate>;
}
