"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Lock } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { ClayButton } from "@/components/ui/ClayPrimitives";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError("Reset token is missing from the URL.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to reset password.");
        return;
      }
      setSuccess(data.message);
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell
      title="Reset Password"
      subtitle="Choose a strong new password for your ExamProfile account"
      footer={
        <Link href="/login" className="text-xs font-bold text-[#7357D9] hover:underline">
          Go to Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs font-semibold text-[#DB5262]">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-[14px] bg-[#239B76]/10 border border-[#239B76]/30 text-xs font-semibold text-[#239B76] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#142B50]">New Password</span>
          <div className="relative">
            <Lock className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, uppercase, lowercase & number"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A]"
            />
          </div>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#142B50]">Confirm New Password</span>
          <div className="relative">
            <Lock className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A]"
            />
          </div>
        </label>

        <ClayButton type="submit" disabled={loading || Boolean(success)} className="w-full justify-center py-3 rounded-[18px]">
          {loading ? "Updating..." : "Update Password"}
        </ClayButton>
      </form>
    </AuthCardShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F5FA]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
