"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { ExamProfileLogo } from "@/components/ui/ExamProfileLogo";

interface AuthCardShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthCardShell({ title, subtitle, children, footer }: AuthCardShellProps) {
  return (
    <div className="min-h-screen bg-[#F3F5FA] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78849A] hover:text-[#142B50] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to ExamProfile
          </Link>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#239B76] bg-white px-2.5 py-1 rounded-full border border-[#E8EBF3]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Secure Session
          </span>
        </div>

        <ClayCard className="p-6 sm:p-8 rounded-[24px] space-y-6">
          <div className="space-y-3 text-center">
            <div className="flex justify-center">
              <ExamProfileLogo />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#142B50]">{title}</h1>
              <p className="text-xs text-[#78849A] mt-1">{subtitle}</p>
            </div>
          </div>

          {children}

          {footer && <div className="pt-4 border-t border-[#E8EBF3] text-center">{footer}</div>}
        </ClayCard>
      </div>
    </div>
  );
}
