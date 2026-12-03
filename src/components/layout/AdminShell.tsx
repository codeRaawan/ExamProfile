"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

const ADMIN_TABS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/organizations", label: "Organisations" },
  { href: "/admin/exams", label: "Examinations" },
  { href: "/admin/recruitments", label: "Recruitment Management" },
  { href: "/admin/verification-queue", label: "Verification Queue" },
  { href: "/admin/studio", label: "Recruitment Studio" },
  { href: "/admin/studio/import", label: "JSON Import Manager" },
  { href: "/admin/monitoring", label: "Monitoring & Notifications" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/settings", label: "System Settings" },
  { href: "/admin/audit", label: "Audit Logs" },
];

export function AdminShell({
  children,
  title = "Admin Control Center",
  subtitle = "Manage organizations, examinations, recruitment cycles, rules, and verification",
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const { settings, updateSettings } = useExamProfile();

  return (
    <AppShell title={title} subtitle={subtitle} showSearch={false}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[16px] bg-[#142B50] text-white text-xs sm:text-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-[#F0ECFF]" />
          <span>
            <strong>Demo Admin Mode:</strong> Role-aware prototype workspace. Changes persist in
            browser localStorage.
          </span>
        </div>
        <Link href="/jobs" className="text-xs font-semibold underline shrink-0">
          Public Catalog →
        </Link>
      </div>

      {/* Admin Sub-Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {ADMIN_TABS.map((tab) => {
          const active =
            tab.href === "/admin"
              ? pathname === "/admin"
              : tab.href === "/admin/studio"
              ? pathname === "/admin/studio" ||
                (pathname.startsWith("/admin/studio/") && pathname !== "/admin/studio/import")
              : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`px-3.5 py-2 rounded-[14px] text-xs font-semibold whitespace-nowrap transition ${
                active
                  ? "clay-inset-violet text-[#7357D9]"
                  : "bg-white border border-[#E8EBF3] text-[#78849A] hover:text-[#142B50]"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {!settings.demoAdminMode ? (
        <ClayCard className="text-center py-12 space-y-4">
          <ShieldAlert className="h-10 w-10 text-[#E6A23C] mx-auto" />
          <h2 className="text-lg font-bold text-[#142B50]">Demo Admin Mode is Disabled</h2>
          <p className="text-sm text-[#78849A] max-w-md mx-auto">
            Enable Demo Admin Mode to create, edit, archive, or verify recruitment records in this
            prototype.
          </p>
          <ClayButton
            variant="primary"
            onClick={() => updateSettings({ demoAdminMode: true })}
          >
            Enable Demo Admin Mode
          </ClayButton>
        </ClayCard>
      ) : (
        children
      )}
    </AppShell>
  );
}
