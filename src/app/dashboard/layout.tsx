import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/dashboard">{children}</CandidateAuthGate>;
}
