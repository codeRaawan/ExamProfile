"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailCheck, XCircle } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { ClayButton } from "@/components/ui/ClayPrimitives";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [status, setStatus] = useState<"idle" | "verifying" | "success" | "error">(
    token ? "verifying" : "idle"
  );
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (!active) return;
        const data = await res.json();
        if (res.ok) {
          setStatus("success");
          setMessage(data.message ?? "Email verified successfully.");
        } else {
          setStatus("error");
          setMessage(data.error ?? "Verification failed.");
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
        setMessage("Network error during verification.");
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleResend = async () => {
    setStatus("verifying");
    const res = await fetch("/api/auth/verify-email", { method: "PUT" });
    const data = await res.json();
    if (res.ok) {
      setStatus("success");
      setMessage(data.deliveryNote ?? data.message ?? "Verification email queued.");
    } else {
      setStatus("error");
      setMessage(data.error ?? "Sign in first to resend verification.");
    }
  };

  return (
    <AuthCardShell
      title="Email Verification"
      subtitle="Confirm your email address to secure your ExamProfile account"
      footer={
        <Link href="/dashboard" className="text-xs font-bold text-[#7357D9] hover:underline">
          Continue to Dashboard
        </Link>
      }
    >
      <div className="space-y-4 text-center">
        {status === "verifying" && (
          <p className="text-sm text-[#78849A]">Verifying your token...</p>
        )}
        {status === "success" && (
          <div className="p-4 rounded-[16px] bg-[#239B76]/10 border border-[#239B76]/30 text-sm font-semibold text-[#239B76] flex items-center justify-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            <span>{message}</span>
          </div>
        )}
        {status === "error" && (
          <div className="p-4 rounded-[16px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-sm font-semibold text-[#DB5262] flex items-center justify-center gap-2">
            <XCircle className="h-5 w-5" />
            <span>{message}</span>
          </div>
        )}
        {status === "idle" && !token && (
          <p className="text-xs text-[#78849A]">
            Open the verification link sent to your email, or request a fresh verification link while signed in.
          </p>
        )}

        <ClayButton type="button" variant="secondary" onClick={handleResend} className="w-full justify-center">
          <MailCheck className="h-4 w-4" />
          Resend Verification Email
        </ClayButton>
      </div>
    </AuthCardShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F5FA]" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
