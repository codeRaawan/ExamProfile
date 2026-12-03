import type { Metadata } from "next";
import Link from "next/link";
import React, { Suspense } from "react";
import { getSessionFromCookies } from "@/lib/auth/session";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const user = await getSessionFromCookies().catch(() => null);

  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#EAEEF9] p-6">
        <div className="max-w-md w-full rounded-[22px] bg-white border border-[#E8EBF3] p-6 text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-extrabold text-[#142B50]">Authentication is required</h1>
          <p className="text-xs text-[#78849A]">
            Sign in with an authorized administrator account to access ExamProfile Admin.
          </p>
          <Link
            href="/admin-login"
            className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#7357D9] text-white text-xs font-bold"
          >
            Admin Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#EAEEF9] p-6">
        <div className="max-w-md w-full rounded-[22px] bg-white border border-[#E8EBF3] p-6 text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-extrabold text-[#142B50]">Admin authorization is required</h1>
          <p className="text-xs text-[#78849A]">
            Your account does not hold an administrator role for this workspace.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#142B50] text-white text-xs font-bold"
          >
            Return to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#EAEEF9] text-xs text-[#78849A]">
          Verifying administrator session...
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
