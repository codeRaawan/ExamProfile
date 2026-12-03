import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function CalendarLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/calendar">{children}</CandidateAuthGate>;
}
