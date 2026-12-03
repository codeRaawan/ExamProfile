import React from "react";
import { CandidateAuthGate } from "@/components/auth/CandidateAuthGate";

export default function NotificationsLayout({ children }: { children: React.ReactNode }) {
  return <CandidateAuthGate redirectPath="/notifications">{children}</CandidateAuthGate>;
}
