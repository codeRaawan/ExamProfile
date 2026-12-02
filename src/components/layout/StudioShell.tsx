"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";

const STUDIO_NAV = [
  { href: "/admin/studio", label: "Overview" },
  { href: "/admin/studio/templates", label: "Template Library" },
  { href: "/admin/studio/editor", label: "JSON Editor & Live Preview" },
  { href: "/admin/studio/import", label: "Import Manager" },
  { href: "/admin/studio/years", label: "Recruitment Year Manager" },
  { href: "/admin/studio/validation", label: "Validation Reports" },
  { href: "/admin/studio/history", label: "Import History & Rollback" },
  { href: "/admin/studio/schemas", label: "Schema Versions" },
  { href: "/admin/studio/bulk", label: "Bulk & ZIP Import" },
];

export function StudioShell({
  children,
  title = "Recruitment Studio (JSON CMS)",
  subtitle = "Template-driven JSON authoring, 5-level validation, live preview, and versioned publishing",
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();

  return (
    <AdminShell title={title} subtitle={subtitle}>
      <div className="p-3 rounded-[18px] bg-[#F0ECFF]/70 border border-[#7357D9]/25 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#7357D9] uppercase tracking-wider px-1">
          <Layers className="h-4 w-4" />
          Recruitment Studio Modules
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STUDIO_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-[12px] text-xs font-semibold transition ${
                  active
                    ? "bg-[#7357D9] text-white shadow-xs"
                    : "bg-white border border-[#E8EBF3] text-[#142B50] hover:border-[#7357D9]/40"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {children}
    </AdminShell>
  );
}
