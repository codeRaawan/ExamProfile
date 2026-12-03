"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, LogIn, Mail } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { ClayButton } from "@/components/ui/ClayPrimitives";
import { isSafeRedirectPath } from "@/lib/routing";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.user) return;
        const role = data.user.role;
        router.replace(role === "ADMIN" || role === "SUPER_ADMIN" ? "/admin" : "/dashboard");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);
  const safeNext = isSafeRedirectPath(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to sign in.");
        return;
      }
      if (safeNext) {
        router.push(safeNext);
      } else if (data.user?.role === "ADMIN" || data.user?.role === "SUPER_ADMIN") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell
      title="Sign in to ExamProfile"
      subtitle="Access your candidate profile, applications, and eligibility workspace"
      footer={
        <p className="text-xs text-[#78849A]">
          New to ExamProfile?{" "}
          <Link href="/register" className="font-bold text-[#7357D9] hover:underline">
            Create a candidate account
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
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#142B50]">Password</span>
            <Link href="/forgot-password" className="text-xs font-semibold text-[#7357D9] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A] focus:outline-none focus:border-[#7357D9]"
            />
          </div>
        </label>

        <ClayButton type="submit" disabled={loading} className="w-full justify-center py-3 rounded-[18px]">
          <LogIn className="h-4 w-4" />
          {loading ? "Signing in..." : "Sign In"}
        </ClayButton>
      </form>
    </AuthCardShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
