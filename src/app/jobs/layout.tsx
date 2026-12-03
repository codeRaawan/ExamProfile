import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function JobsLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/jobs">{children}</CandidateAuthGate>;
}
