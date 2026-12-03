"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileJson,
  GraduationCap,
  History,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Palette,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

const ADMIN_TABS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/organizations", label: "Organisations", icon: Building2 },
  { href: "/admin/exams", label: "Examinations", icon: GraduationCap },
  { href: "/admin/branding", label: "Branding Registry", icon: Palette },
  { href: "/admin/recruitments", label: "Recruitment Management", icon: Briefcase },
  { href: "/admin/verification-queue", label: "Verification Queue", icon: ClipboardCheck },
  { href: "/admin/studio", label: "Recruitment Studio", icon: Layers },
  { href: "/admin/studio/import", label: "JSON Import Manager", icon: FileJson },
  { href: "/admin/monitoring", label: "Monitoring & Notifications", icon: Activity },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "System Settings", icon: Settings },
  { href: "/admin/audit", label: "Audit Logs", icon: History },
] as const;

interface AdminUserInfo {
  name: string;
  email: string;
  role: string;
}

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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUserInfo | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.user) return;
        setAdminUser({
          name: data.user.name || "Administrator",
          email: data.user.email || "",
          role: data.user.role || "ADMIN",
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isTabActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    if (href === "/admin/studio") {
      return (
        pathname === "/admin/studio" ||
        (pathname.startsWith("/admin/studio/") && pathname !== "/admin/studio/import")
      );
    }
    return pathname.startsWith(href);
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.location.assign("/admin-login");
  };

  const initials = (adminUser?.name || "AD")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4 gap-4">
      <div className="space-y-5 min-h-0 flex-1 flex flex-col">
        <Link href="/admin" className="flex items-center gap-2.5 px-2 shrink-0">
          <Image
            src="/examprofile-logo.png"
            alt="ExamProfile Logo"
            width={36}
            height={36}
            className="rounded-xl shadow-sm"
          />
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight text-[#142B50] leading-tight">
              Exam<span className="text-[#7357D9]">Profile</span>
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7357D9]">
              Admin Console
            </p>
          </div>
        </Link>

        <div className="space-y-1 overflow-y-auto pr-1 flex-1">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#78849A]">
            Governance &amp; Operations
          </p>
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isTabActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[14px] text-xs font-semibold transition ${
                  active
                    ? "clay-inset-violet text-[#7357D9] font-bold"
                    : "text-[#4F5D75] hover:bg-[#F3F5FA] hover:text-[#142B50]"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#7357D9]" : "text-[#78849A]"}`} />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-[#E8EBF3] space-y-2.5 shrink-0">
        <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#78849A]">
          Admin Session
        </p>
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
          <div className="h-9 w-9 rounded-full bg-[#142B50] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#142B50] truncate">
              {adminUser?.name ?? "Administrator"}
            </p>
            <p className="text-[10px] font-semibold text-[#78849A] truncate">
              {adminUser?.role ?? "ADMIN"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-[14px] text-xs font-bold text-[#DB5262] bg-[#FFF5F6] hover:bg-[#FFE8EB] transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F5FA] text-[#142B50] flex flex-col lg:flex-row">
      {/* Desktop Admin Sidebar */}
      <aside className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-[#E8EBF3]">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E8EBF3] px-4 py-3 flex items-center justify-between gap-3">
        <Link href="/admin" className="flex items-center gap-2 min-w-0">
          <Image
            src="/examprofile-logo.png"
            alt="ExamProfile Logo"
            width={30}
            height={30}
            className="rounded-lg"
          />
          <span className="text-sm font-extrabold text-[#142B50] truncate">
            Exam<span className="text-[#7357D9]">Profile</span>{" "}
            <span className="text-xs font-bold text-[#7357D9]">Admin</span>
          </span>
        </Link>
        <button
          type="button"
          aria-label="Open admin navigation"
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-[12px] bg-[#F3F5FA] text-[#142B50] cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#142B50]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] bg-white h-full shadow-2xl">
            <button
              type="button"
              aria-label="Close admin navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-[#78849A] hover:text-[#142B50] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#142B50] tracking-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#78849A] mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#142B50] text-white text-xs font-semibold shrink-0 self-start sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5 text-[#F0ECFF]" />
            <span>Authenticated Admin Workspace</span>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
