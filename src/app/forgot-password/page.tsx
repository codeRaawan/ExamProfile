"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, Mail } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { ClayButton } from "@/components/ui/ClayPrimitives";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to process request.");
        return;
      }
      setStatusMessage(data.message);
    } catch {
      setError("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell
      title="Forgot Password"
      subtitle="Request a single-use password reset link"
      footer={
        <Link href="/login" className="text-xs font-bold text-[#7357D9] hover:underline">
          Return to Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs font-semibold text-[#DB5262]">
            {error}
          </div>
        )}
        {statusMessage && (
          <div className="p-3 rounded-[14px] bg-[#239B76]/10 border border-[#239B76]/30 text-xs font-semibold text-[#239B76]">
            {statusMessage}
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#142B50]">Registered Email Address</span>
          <div className="relative">
            <Mail className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aspirant@example.com"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A] focus:outline-none focus:border-[#7357D9]"
            />
          </div>
        </label>

        <ClayButton type="submit" disabled={loading} className="w-full justify-center py-3 rounded-[18px]">
          <KeyRound className="h-4 w-4" />
          {loading ? "Processing..." : "Send Reset Link"}
        </ClayButton>
      </form>
    </AuthCardShell>
  );
}
