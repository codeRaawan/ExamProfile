"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCheck,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useExamProfile } from "@/context/ExamProfileContext";
import { cn, DemoDataNotice } from "@/components/ui/ClayPrimitives";
import { ExamProfileLogo } from "@/components/ui/ExamProfileLogo";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Explore Jobs", icon: Briefcase },
  { href: "/my-jobs", label: "My Jobs", icon: ClipboardCheck },
  { href: "/eligibility", label: "Eligibility", icon: Sparkles },
  { href: "/applications", label: "Tracker", icon: ClipboardCheck },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/syllabus", label: "Syllabus & PYQs", icon: BookOpen },
  { href: "/intelligence", label: "Intelligence", icon: BarChart3 },
  { href: "/workspace", label: "Workspace", icon: FolderKanban },
  { href: "/documents", label: "Document Vault", icon: FileText },
];

const SECONDARY_NAV = [
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "My Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/admin", label: "Admin Panel", icon: ShieldCheck },
];

const MOBILE_BOTTOM_NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/my-jobs", label: "My Jobs", icon: ClipboardCheck },
  { href: "/eligibility", label: "Eligibility", icon: Sparkles },
];

export function AppShell({
  children,
  title,
  subtitle,
  showSearch = true,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  showSearch?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    profile,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    settings,
  } = useExamProfile();
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user?.role) {
          setIsAdmin(data.user.role === "ADMIN" || data.user.role === "SUPER_ADMIN");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const visibleSecondaryNav = SECONDARY_NAV.filter((item) => item.href !== "/admin" || isAdmin);

  const visibleNotifications = notifications.filter((n) => !n.dismissed);
  const unreadCount = visibleNotifications.filter((n) => !n.read).length;

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) {
      router.push("/jobs");
      return;
    }
    router.push(`/jobs?q=${encodeURIComponent(q)}`);
  };

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F3F5FA] text-[#17243A]">
      {/* Desktop Floating Clay Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-3 lg:left-3 clay-card px-4 py-6 z-30">
        <Link href="/" className="px-2 mb-7 block">
          <ExamProfileLogo size="md" />
        </Link>

        <nav aria-label="Main Navigation" className="flex-1 space-y-1.5 overflow-y-auto">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#78849A] mb-2">
            Workspace
          </p>
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] text-sm font-medium transition-all",
                  active
                    ? "clay-inset-violet text-[#7357D9] font-semibold"
                    : "text-[#17243A] hover:bg-[#F3F5FA]"
                )}
              >
                <Icon className={cn("h-4.5 w-4.5", active ? "text-[#7357D9]" : "text-[#78849A]")} />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#78849A] mb-2">
              Account & Control
            </p>
            {visibleSecondaryNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] text-sm font-medium transition-all",
                    active
                      ? "clay-inset-violet text-[#7357D9] font-semibold"
                      : "text-[#17243A] hover:bg-[#F3F5FA]"
                  )}
                >
                  <Icon
                    className={cn("h-4.5 w-4.5", active ? "text-[#7357D9]" : "text-[#78849A]")}
                  />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <Link
          href="/profile"
          className="mt-4 p-3 rounded-[18px] bg-[#F3F5FA] border border-[#E8EBF3] flex items-center gap-3 hover:bg-[#F0ECFF]/60 transition"
        >
          <div className="h-9 w-9 rounded-full bg-[#142B50] text-white flex items-center justify-center text-xs font-bold shrink-0">
            {profile.fullName
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase() || "EP"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#17243A] truncate">{profile.fullName}</p>
            <p className="text-xs text-[#78849A] truncate">
              {profile.category} · {profile.domicileState || "India"}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={async () => {
            try {
              await fetch("/api/auth/logout", { method: "POST" });
            } finally {
              window.location.assign("/");
            }
          }}
          className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[14px] text-xs font-semibold text-[#DB5262] bg-[#DB5262]/8 hover:bg-[#DB5262]/15 transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-76 flex flex-col min-w-0 pb-24 lg:pb-10">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#EDF1F9]/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/"
                className="lg:hidden shrink-0"
                aria-label="ExamProfile Home"
              >
                <ExamProfileLogo size="sm" showText={false} />
              </Link>
              <div className="min-w-0">
                {title && (
                  <h1 className="text-xl sm:text-[28px] font-bold tracking-tight text-[#142B50] truncate">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="text-xs sm:text-[15px] text-[#78849A] truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {showSearch && (
                <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative">
                  <Search className="h-4 w-4 text-[#78849A] absolute left-3.5 pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search SSC, UPSC, BPSC..."
                    aria-label="Search recruitments"
                    className="w-60 lg:w-72 pl-9 pr-4 py-2 text-sm bg-white border border-[#E8EBF3] rounded-[16px] shadow-xs focus:border-[#7357D9] focus:outline-none"
                  />
                </form>
              )}

              {/* Notification Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative h-10 w-10 rounded-[14px] bg-white border border-[#E8EBF3] flex items-center justify-center text-[#142B50] hover:bg-[#F0ECFF] transition cursor-pointer"
                >
                  <Bell className="h-4.5 w-4.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4.5 min-w-[18px] px-1 rounded-full bg-[#DB5262] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-96 clay-card p-4 z-50">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold text-[#142B50]">Notifications</span>
                      <div className="flex items-center gap-3">
                        <Link
                          href="/notifications"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-semibold text-[#142B50] hover:text-[#7357D9]"
                        >
                          View All →
                        </Link>
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-[#7357D9] inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {visibleNotifications.length === 0 ? (
                        <p className="text-xs text-[#78849A] py-4 text-center">
                          No active notifications.
                        </p>
                      ) : (
                        visibleNotifications.map((n) => (
                          <div
                            key={n.id}
                            className={cn(
                              "p-3 rounded-[14px] border transition flex items-start justify-between gap-2",
                              n.read
                                ? "bg-[#F8F9FD] border-[#E8EBF3]"
                                : "bg-[#F0ECFF]/70 border-[#7357D9]/25"
                            )}
                          >
                            <div
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifOpen(false);
                                if (n.href) router.push(n.href);
                              }}
                              className="cursor-pointer min-w-0 flex-1"
                            >
                              <p className="text-xs font-bold text-[#142B50]">{n.title}</p>
                              <p className="text-xs text-[#78849A] mt-0.5">{n.message}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => dismissNotification(n.id)}
                              aria-label="Dismiss notification"
                              className="text-[#78849A] hover:text-[#142B50] p-1 cursor-pointer shrink-0"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/profile"
                aria-label="User Profile"
                className="h-10 w-10 rounded-[14px] bg-[#142B50] text-white flex items-center justify-center text-xs font-bold shadow-xs"
              >
                {profile.fullName
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase() || "EP"}
              </Link>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {settings.showDemoBanner && <DemoDataNotice compact />}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Floating Clay Bottom Dock (iPhone-first) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-3 inset-x-3 z-30 clay-card px-1.5 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 min-h-[44px] min-w-[44px] px-2 py-1.5 rounded-[14px] text-[11px] font-medium transition",
                active ? "text-[#7357D9] bg-[#F0ECFF]" : "text-[#78849A]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          aria-controls="mobile-more-drawer"
          className="flex flex-col items-center justify-center gap-1 min-h-[44px] min-w-[44px] px-2 py-1.5 rounded-[14px] text-[11px] font-medium text-[#78849A] cursor-pointer"
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {moreOpen && (
        <div
          id="mobile-more-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
          className="lg:hidden fixed inset-0 z-50 bg-[#0C1C35]/40 backdrop-blur-xs flex items-end"
        >
          <div className="w-full max-h-[82vh] overflow-y-auto bg-white rounded-t-[26px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-[#142B50]">All ExamProfile Tools</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="h-11 w-11 rounded-full bg-[#F3F5FA] flex items-center justify-center cursor-pointer"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
              {[...PRIMARY_NAV.slice(4), ...visibleSecondaryNav].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 min-h-[44px] p-3 rounded-[16px] text-sm font-semibold transition",
                      active
                        ? "clay-inset-violet text-[#7357D9]"
                        : "bg-[#F3F5FA] text-[#142B50]"
                    )}
                  >
                    <Icon className="h-4 w-4 text-[#7357D9] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <button
              type="button"
              onClick={async () => {
                setMoreOpen(false);
                try {
                  await fetch("/api/auth/logout", { method: "POST" });
                } finally {
                  window.location.assign("/");
                }
              }}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-[14px] text-sm font-semibold text-[#DB5262] bg-[#DB5262]/10 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
