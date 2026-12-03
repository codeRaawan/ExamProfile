import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function DocumentsLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/documents">{children}</CandidateAuthGate>;
}
