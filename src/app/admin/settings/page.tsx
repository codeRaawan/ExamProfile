"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Save, Settings } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";

export default function AdminSystemSettingsPage() {
  const [defaultSchemaVersion, setDefaultSchemaVersion] = useState("1.0.0");
  const [maxPayloadBytes, setMaxPayloadBytes] = useState(524288);
  const [maxNestingDepth, setMaxNestingDepth] = useState(4);
  const [requireVerificationBeforePublish, setRequireVerificationBeforePublish] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/drpe/settings")
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          const s = data.settings;
          if (s) {
            setDefaultSchemaVersion(s.defaultSchemaVersion);
            setMaxPayloadBytes(s.maxPayloadBytes);
            setMaxNestingDepth(s.maxNestingDepth);
            setRequireVerificationBeforePublish(Boolean(s.requireVerificationBeforePublish));
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const res = await fetch("/api/admin/drpe/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        defaultSchemaVersion,
        maxPayloadBytes: Number(maxPayloadBytes),
        maxNestingDepth: Number(maxNestingDepth),
        requireVerificationBeforePublish,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to update settings (SUPER_ADMIN required).");
      return;
    }
    setSaved(true);
  };

  return (
    <AdminShell
      title="System Settings"
      subtitle="Essential PostgreSQL-backed DRPE profile, import, and publishing configuration (SUPER_ADMIN)"
    >
      <ClayCard className="max-w-2xl space-y-5">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#7357D9]" />
          <h2 className="text-base font-extrabold text-[#142B50]">DRPE Profile &amp; Import Rules</h2>
        </div>

        {loading ? (
          <p className="text-xs text-[#78849A]">Loading settings...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            {error && <div className="p-3 rounded-[12px] bg-[#DB5262]/10 text-[#DB5262] font-semibold">{error}</div>}
            {saved && <div className="p-3 rounded-[12px] bg-[#239B76]/10 text-[#239B76] font-semibold">System settings saved to PostgreSQL.</div>}

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold text-[#142B50]">Default Profile Schema Version</span>
                <select
                  value={defaultSchemaVersion}
                  onChange={(e) => setDefaultSchemaVersion(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                >
                  <option value="1.0.0">1.0.0</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[#142B50]">Max JSON File Size (bytes)</span>
                <input
                  type="number"
                  value={maxPayloadBytes}
                  onChange={(e) => setMaxPayloadBytes(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[#142B50]">Max Section Nesting Depth</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={maxNestingDepth}
                  onChange={(e) => setMaxNestingDepth(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
                />
              </label>
            </div>

            <label className="flex items-center justify-between p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] cursor-pointer">
              <div>
                <p className="font-bold text-[#142B50]">Require Verification Before Publication</p>
                <p className="text-[11px] text-[#78849A]">
                  Blocks publishing DRPE profiles until status is VERIFIED.
                </p>
              </div>
              <input
                type="checkbox"
                checked={requireVerificationBeforePublish}
                onChange={(e) => setRequireVerificationBeforePublish(e.target.checked)}
                className="h-4 w-4 accent-[#7357D9]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Link href="/settings/security" className="font-bold text-[#7357D9] hover:underline">
                Manage Account Security &amp; Sessions →
              </Link>
              <ClayButton type="submit" size="sm">
                <Save className="h-3.5 w-3.5" /> Save System Settings
              </ClayButton>
            </div>
          </form>
        )}
      </ClayCard>
    </AdminShell>
  );
}
