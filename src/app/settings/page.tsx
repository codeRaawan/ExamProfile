"use client";

import React, { useState } from "react";
import Link from "next/link";
import { RotateCcw, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

export default function SettingsPage() {
  const { settings, updateSettings, resetAllDemoData } = useExamProfile();
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    resetAllDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2500);
  };

  return (
    <AppShell
      title="Application Settings"
      subtitle="Configure prototype preferences, demo admin access, and local storage"
    >
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-4">
          <h2 className="text-lg font-bold text-[#142B50]">Interface & Alerts</h2>

          <label className="flex items-center justify-between p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[#142B50]">Show Demo Data Notice Banner</p>
              <p className="text-xs text-[#78849A]">
                Displays clear non-official provenance reminder across workspace pages.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.showDemoBanner}
              onChange={(e) => updateSettings({ showDemoBanner: e.target.checked })}
              className="h-4 w-4 accent-[#7357D9]"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[#142B50]">Compact Card Density</p>
              <p className="text-xs text-[#78849A]">Tighter spacing on recruitment cards.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.compactCards}
              onChange={(e) => updateSettings({ compactCards: e.target.checked })}
              className="h-4 w-4 accent-[#7357D9]"
            />
          </label>

          <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#142B50]">Deadline Reminder Window</p>
              <p className="text-xs text-[#78849A]">Highlight deadlines closing within N days.</p>
            </div>
            <select
              value={settings.deadlineReminderDays}
              onChange={(e) => updateSettings({ deadlineReminderDays: Number(e.target.value) })}
              className="px-3 py-2 text-sm bg-white border border-[#E8EBF3] rounded-[12px]"
            >
              <option value={3}>3 days</option>
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
            </select>
          </div>
        </ClayCard>

        <ClayCard className="space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#7357D9]" />
            <h2 className="text-lg font-bold text-[#142B50]">Prototype & Admin Mode</h2>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[#142B50]">Enable Demo Admin Mode</p>
              <p className="text-xs text-[#78849A]">
                Allows CRUD operations in /admin/* (not production authentication).
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.demoAdminMode}
              onChange={(e) => updateSettings({ demoAdminMode: e.target.checked })}
              className="h-4 w-4 accent-[#7357D9]"
            />
          </label>

          <div className="p-4 rounded-[16px] bg-[#DB5262]/8 border border-[#DB5262]/20 space-y-3">
            <p className="text-sm font-bold text-[#142B50]">Reset Local Prototype Data</p>
            <p className="text-xs text-[#78849A]">
              Clears localStorage edits to profile, applications, documents, bookmarks, and admin
              overrides, restoring the initial 22 demo recruitments.
            </p>
            <ClayButton variant="danger" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset All Demo Data
            </ClayButton>
            {resetDone && (
              <p className="text-xs font-semibold text-[#239B76]">
                Demo state restored successfully.
              </p>
            )}
          </div>
        </ClayCard>
      </div>

      <ClayCard className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#142B50]">Account, Security & Privacy</h2>
          <p className="text-xs text-[#78849A]">
            Manage PostgreSQL-backed sessions, password recovery, email verification, and data export.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/login">
            <ClayButton variant="secondary" size="sm">Sign In</ClayButton>
          </Link>
          <Link href="/settings/security">
            <ClayButton variant="secondary" size="sm">Security & Sessions</ClayButton>
          </Link>
          <Link href="/settings/privacy">
            <ClayButton variant="secondary" size="sm">Privacy & Deletion</ClayButton>
          </Link>
        </div>
      </ClayCard>
    </AppShell>
  );
}
