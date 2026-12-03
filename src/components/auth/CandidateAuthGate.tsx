import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth/session";

async function CandidateSessionCheck({
  children,
  redirectPath,
}: {
  children: React.ReactNode;
  redirectPath: string;
}) {
  const user = await getSessionFromCookies().catch(() => null);
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(redirectPath)}`);
  }
  return <>{children}</>;
}

export function CandidateAuthGate({
  children,
  redirectPath,
}: {
  children: React.ReactNode;
  redirectPath: string;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#EAEEF9] text-xs text-[#78849A]">
          Verifying candidate session...
        </div>
      }
    >
      <CandidateSessionCheck redirectPath={redirectPath}>{children}</CandidateSessionCheck>
    </Suspense>
  );
}
