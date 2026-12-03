import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function SyllabusLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/syllabus">{children}</CandidateAuthGate>;
}
