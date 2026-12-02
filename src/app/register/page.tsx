"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, User, UserPlus } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { ClayButton } from "@/components/ui/ClayPrimitives";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          confirmPassword,
          acceptedTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed.");
        return;
      }
      router.push("/profile");
      router.refresh();
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell
      title="Create Candidate Account"
      subtitle="Register to save your profile, applications, and deterministic eligibility checks"
      footer={
        <p className="text-xs text-[#78849A]">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-[#7357D9] hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs font-semibold text-[#DB5262]"
          >
            {error}
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#142B50]">Full Name</span>
          <div className="relative">
            <User className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Kumar"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A] focus:outline-none focus:border-[#7357D9]"
            />
          </div>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#142B50]">Email Address</span>
          <div className="relative">
            <Mail className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aspirant@example.com"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A] focus:outline-none focus:border-[#7357D9]"
            />
          </div>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#142B50]">Password</span>
          <div className="relative">
            <Lock className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, uppercase, lowercase & number"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A] focus:outline-none focus:border-[#7357D9]"
            />
          </div>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#142B50]">Confirm Password</span>
          <div className="relative">
            <Lock className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A] focus:outline-none focus:border-[#7357D9]"
            />
          </div>
        </label>

        <label className="flex items-start gap-2.5 text-xs text-[#78849A] cursor-pointer">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#7357D9]"
          />
          <span>
            I agree to the ExamProfile Terms of Service and Privacy Policy (candidate role assigned).
          </span>
        </label>

        <ClayButton type="submit" disabled={loading} className="w-full justify-center py-3 rounded-[18px]">
          <UserPlus className="h-4 w-4" />
          {loading ? "Creating account..." : "Create Account"}
        </ClayButton>
      </form>
    </AuthCardShell>
  );
}
