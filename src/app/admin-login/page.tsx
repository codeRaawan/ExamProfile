"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { ClayButton } from "@/components/ui/ClayPrimitives";
import { isSafeRedirectPath } from "@/lib/routing";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.user) return;
        if (data.user.role === "ADMIN" || data.user.role === "SUPER_ADMIN") {
          router.replace("/admin");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);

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
        body: JSON.stringify({ email, password, portal: "admin" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to sign in.");
        return;
      }
      if (data.user?.role !== "ADMIN" && data.user?.role !== "SUPER_ADMIN") {
        await fetch("/api/auth/logout", { method: "POST" });
        setError("Administrator role required for admin access.");
        return;
      }
      const next = isSafeRedirectPath(searchParams.get("next"));
      window.location.assign(next && next.startsWith("/admin") ? next : "/admin");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell
      title="Administrator Access"
      subtitle="Restricted ExamProfile governance & verification portal"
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
          <span className="text-xs font-bold text-[#142B50]">Admin Email</span>
          <div className="relative">
            <Mail className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@examprofile.in"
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
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[16px] text-[#17243A] focus:outline-none focus:border-[#7357D9]"
            />
          </div>
        </label>

        <ClayButton type="submit" variant="primary" className="w-full" disabled={loading}>
          <ShieldCheck className="h-4 w-4" />
          {loading ? "Verifying..." : "Sign In to Admin"}
        </ClayButton>
      </form>
    </AuthCardShell>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <AuthCardShell title="Administrator Access" subtitle="Loading...">
          <div className="py-8 text-center text-xs text-[#78849A]">Loading...</div>
        </AuthCardShell>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
