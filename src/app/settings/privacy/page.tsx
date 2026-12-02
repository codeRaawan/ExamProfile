"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Download, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";

export default function PrivacySettingsPage() {
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    setError(null);
    const res = await fetch("/api/profile");
    if (!res.ok) {
      setError("Sign in to export your server-backed profile data.");
      return;
    }
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "examprofile-personal-data.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Personal profile export downloaded.");
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    const res = await fetch("/api/settings/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmation, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Unable to process account deletion.");
      return;
    }
    setStatus("Your account has been deactivated and anonymized. Active sessions have been revoked.");
  };

  return (
    <AppShell
      title="Privacy & Data Governance"
      subtitle="Export personal profile data or initiate controlled account anonymization"
    >
      <div className="grid lg:grid-cols-2 gap-5">
        <ClayCard className="space-y-4">
          <div className="flex items-center gap-2">
            <Download className="h-5 w-5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Export Personal Data</h2>
          </div>
          <p className="text-xs text-[#78849A]">
            Download a JSON copy of your server-stored candidate profile and account metadata.
          </p>
          <ClayButton type="button" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Download My Data (JSON)
          </ClayButton>
        </ClayCard>

        <ClayCard className="space-y-4 border-[#DB5262]/30">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#DB5262]" />
            <h2 className="text-base font-bold text-[#DB5262]">Controlled Account Deletion</h2>
          </div>
          <p className="text-xs text-[#78849A]">
            Deactivates login access, revokes all active sessions, and anonymizes personal identifiers
            while preserving audit integrity.
          </p>

          {error && (
            <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs font-semibold text-[#DB5262]">
              {error}
            </div>
          )}
          {status && (
            <div className="p-3 rounded-[14px] bg-[#239B76]/10 border border-[#239B76]/30 text-xs font-semibold text-[#239B76]">
              {status}
            </div>
          )}

          <form onSubmit={handleDelete} className="space-y-3">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional reason"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
            />
            <input
              type="text"
              required
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder='Type "DELETE MY ACCOUNT" to confirm'
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
            />
            <ClayButton type="submit" variant="danger">
              <AlertTriangle className="h-4 w-4" />
              Request Account Deletion
            </ClayButton>
          </form>

          <Link href="/settings/security" className="inline-block text-xs font-bold text-[#7357D9] hover:underline">
            Back to Security Settings
          </Link>
        </ClayCard>
      </div>
    </AppShell>
  );
}
