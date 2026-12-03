import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/workspace">{children}</CandidateAuthGate>;
}
