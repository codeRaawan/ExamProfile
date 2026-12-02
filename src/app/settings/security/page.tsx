"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, Laptop, LogOut, Mail, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";

interface SessionItem {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

interface AccountSummary {
  name: string;
  email: string;
  role: string;
  emailVerifiedAt: string | null;
}

export default function SecuritySettingsPage() {
  const [account, setAccount] = useState<AccountSummary | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");

  const loadAccount = async () => {
    const res = await fetch("/api/settings/account");
    if (res.status === 401) {
      setUnauthenticated(true);
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setAccount(data.account);
      setSessions(data.sessions ?? []);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/settings/account")
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setUnauthenticated(true);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (!active) return;
          setAccount(data.account);
          setSessions(data.sessions ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch("/api/settings/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_password",
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Unable to change password.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setMessage("Password updated and all other sessions revoked.");
    await loadAccount();
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch("/api/settings/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_email",
        newEmail,
        currentPassword: emailPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Unable to update email.");
      return;
    }
    setNewEmail("");
    setEmailPassword("");
    setMessage("Email updated. Please verify your new email address.");
    await loadAccount();
  };

  const revokeSession = async (sessionId?: string, all = false) => {
    const res = await fetch("/api/settings/sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(all ? { all: true } : { sessionId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.signedOut) {
        setUnauthenticated(true);
        setSessions([]);
      } else {
        await loadAccount();
      }
    }
  };

  return (
    <AppShell
      title="Account & Security Settings"
      subtitle="Manage password, email verification, and active server-side sessions"
    >
      {unauthenticated ? (
        <ClayCard className="p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-[#142B50]">
            Sign in with your ExamProfile account to manage security and active sessions.
          </p>
          <Link href="/login">
            <ClayButton>Sign In</ClayButton>
          </Link>
        </ClayCard>
      ) : (
        <div className="space-y-5">
          {error && (
            <div className="p-3 rounded-[14px] bg-[#DB5262]/10 border border-[#DB5262]/30 text-xs font-semibold text-[#DB5262]">
              {error}
            </div>
          )}
          {message && (
            <div className="p-3 rounded-[14px] bg-[#239B76]/10 border border-[#239B76]/30 text-xs font-semibold text-[#239B76]">
              {message}
            </div>
          )}

          {account && (
            <ClayCard className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#78849A]">Signed in as</p>
                <p className="text-base font-extrabold text-[#142B50]">{account.email}</p>
                <p className="text-xs text-[#78849A]">
                  Role: <span className="font-bold text-[#7357D9]">{account.role}</span> · Email{" "}
                  {account.emailVerifiedAt ? "Verified" : "Pending Verification"}
                </p>
              </div>
              <div className="flex gap-2">
                <Link href="/settings/privacy">
                  <ClayButton variant="secondary" size="sm">
                    Privacy & Deletion
                  </ClayButton>
                </Link>
              </div>
            </ClayCard>
          )}

          <div className="grid lg:grid-cols-2 gap-5">
            <ClayCard className="space-y-4">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-[#7357D9]" />
                <h2 className="text-base font-bold text-[#142B50]">Change Password</h2>
              </div>
              <form onSubmit={handleChangePassword} className="space-y-3">
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                />
                <ClayButton type="submit">Update Password</ClayButton>
              </form>
            </ClayCard>

            <ClayCard className="space-y-4">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-[#7357D9]" />
                <h2 className="text-base font-bold text-[#142B50]">Change Email (Re-verification)</h2>
              </div>
              <form onSubmit={handleChangeEmail} className="space-y-3">
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="New email address"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                />
                <input
                  type="password"
                  required
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="Confirm current password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
                />
                <ClayButton type="submit" variant="secondary">
                  Change Email
                </ClayButton>
              </form>
            </ClayCard>
          </div>

          <ClayCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#239B76]" />
                <h2 className="text-base font-bold text-[#142B50]">Active Sessions</h2>
              </div>
              <ClayButton
                type="button"
                variant="danger"
                size="sm"
                onClick={() => void revokeSession(undefined, true)}
              >
                <LogOut className="h-4 w-4" />
                Logout All Devices
              </ClayButton>
            </div>
            <div className="space-y-2.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[16px] bg-[#F8F9FD] border border-[#E8EBF3]"
                >
                  <div className="flex items-center gap-3">
                    <Laptop className="h-4 w-4 text-[#7357D9]" />
                    <div>
                      <p className="text-xs font-bold text-[#142B50]">
                        {s.userAgent || "Browser Session"}{" "}
                        {s.isCurrent && (
                          <span className="ml-1.5 text-[11px] text-[#239B76]">(Current)</span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#78849A]">
                        IP: {s.ipAddress || "local"} · Started {new Date(s.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <ClayButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void revokeSession(s.id, false)}
                  >
                    Revoke
                  </ClayButton>
                </div>
              ))}
            </div>
          </ClayCard>
        </div>
      )}
    </AppShell>
  );
}
