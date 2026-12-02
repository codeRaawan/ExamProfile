"use client";

import React, { useState } from "react";
import { Settings } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

export default function AdminSystemSettingsPage() {
  const { settings, updateSettings, recordAuditLog, profile } = useExamProfile();
  const [requireVerifierForPublish, setRequireVerifierForPublish] = useState(true);
  const [defaultSchemaVersion, setDefaultSchemaVersion] = useState("2.0");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    recordAuditLog({
      actorId: profile.email,
      actorRole: "SUPER_ADMIN",
      action: "UPDATE_SYSTEM_SETTINGS",
      entityType: "SystemSettings",
      entityId: "global",
      detail: `Schema v${defaultSchemaVersion}, VerifierGate=${requireVerifierForPublish}`,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AdminShell
      title="Admin · System Settings"
      subtitle="Global governance for JSON schemas, verification gates, and monitoring defaults"
    >
      <ClayCard className="max-w-2xl space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="h-4.5 w-4.5 text-[#7357D9]" />
          <h2 className="text-base font-bold text-[#142B50]">CMS & Verification Policies</h2>
        </div>

        <label className="flex items-center justify-between p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] text-sm cursor-pointer">
          <div>
            <p className="font-bold text-[#142B50]">Require Verifier Approval to Publish</p>
            <p className="text-xs text-[#78849A]">
              Blocks publishing unverified salary, vacancy, eligibility, or cutoff data.
            </p>
          </div>
          <input
            type="checkbox"
            checked={requireVerifierForPublish}
            onChange={(e) => setRequireVerifierForPublish(e.target.checked)}
            className="h-4 w-4 accent-[#7357D9]"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] text-sm cursor-pointer">
          <div>
            <p className="font-bold text-[#142B50]">Demo Admin Mode Enabled</p>
            <p className="text-xs text-[#78849A]">
              Controls whether admin CRUD tools are unlocked in the browser prototype.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.demoAdminMode}
            onChange={(e) => updateSettings({ demoAdminMode: e.target.checked })}
            className="h-4 w-4 accent-[#7357D9]"
          />
        </label>

        <div className="p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3] flex items-center justify-between text-sm">
          <div>
            <p className="font-bold text-[#142B50]">Default JSON CMS Schema Version</p>
            <p className="text-xs text-[#78849A]">Used when generating new contextual templates.</p>
          </div>
          <select
            value={defaultSchemaVersion}
            onChange={(e) => setDefaultSchemaVersion(e.target.value)}
            className="px-3 py-1.5 bg-white border border-[#E8EBF3] text-xs font-semibold"
          >
            <option value="2.0">v2.0 (Latest)</option>
            <option value="1.1">v1.1</option>
          </select>
        </div>

        <ClayButton variant="primary" size="sm" onClick={handleSave}>
          Save System Settings
        </ClayButton>
        {saved && (
          <p className="text-xs font-semibold text-[#239B76]">
            System settings saved and logged in Audit Logs.
          </p>
        )}
      </ClayCard>
    </AdminShell>
  );
}
