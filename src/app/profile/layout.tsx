import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/profile">{children}</CandidateAuthGate>;
}
