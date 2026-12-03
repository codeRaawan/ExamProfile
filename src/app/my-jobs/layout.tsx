import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function MyJobsLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/my-jobs">{children}</CandidateAuthGate>;
}
