"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Shield, UserCheck, UserX } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "CANDIDATE" | "ADMIN" | "SUPER_ADMIN";
  accountStatus: "ACTIVE" | "DISABLED" | "SUSPENDED" | "PENDING_VERIFICATION" | "DELETED";
  lastLoginAt: string | null;
  createdAt: string;
  adminPermissions: Array<{
    id: string;
    permission: string;
    organizationId: string | null;
  }>;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/users");
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to load users.");
    } else {
      setUsers(data.users ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const runAction = async (payload: Record<string, unknown>, msg: string) => {
    setError(null);
    setStatusMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Action failed.");
      return;
    }
    setStatusMsg(msg);
    await loadUsers();
  };

  return (
    <AdminShell
      title="Users & Role Management"
      subtitle="PostgreSQL-backed users, role assignment, and organisation-level admin access (SUPER_ADMIN)"
    >
      {forbidden ? (
        <ClayCard className="p-6 text-center space-y-3">
          <Shield className="h-8 w-8 text-[#E6A23C] mx-auto" />
          <p className="text-sm font-bold text-[#142B50]">
            SUPER_ADMIN sign-in is required to view and manage administrative users.
          </p>
          <Link href="/login">
            <ClayButton>Sign In</ClayButton>
          </Link>
        </ClayCard>
      ) : (
        <div className="space-y-4">
          <ClayCard className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[240px] flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#78849A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users by name, email, or role..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
            <span className="text-xs font-bold text-[#78849A]">{filtered.length} user(s)</span>
          </ClayCard>

          {error && <div className="p-3 rounded-[14px] bg-[#DB5262]/10 text-xs font-semibold text-[#DB5262]">{error}</div>}
          {statusMsg && <div className="p-3 rounded-[14px] bg-[#239B76]/10 text-xs font-semibold text-[#239B76]">{statusMsg}</div>}

          <ClayCard className="p-0 overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#78849A]">Loading users...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#F8F9FD] border-b border-[#E8EBF3] text-[#78849A]">
                    <tr>
                      <th className="py-3 px-4 font-bold">User</th>
                      <th className="py-3 px-4 font-bold">Role</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                      <th className="py-3 px-4 font-bold">Org Scopes</th>
                      <th className="py-3 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EBF3]">
                    {filtered.map((u) => (
                      <tr key={u.id} className="hover:bg-[#F8F9FD]/60">
                        <td className="py-3 px-4">
                          <p className="font-bold text-[#142B50]">{u.name || "Unnamed User"}</p>
                          <p className="text-[11px] text-[#78849A]">{u.email}</p>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={u.role}
                            onChange={(e) =>
                              void runAction(
                                { action: "change_role", userId: u.id, role: e.target.value },
                                `Updated role for ${u.email}.`
                              )
                            }
                            className="px-2.5 py-1 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px] font-bold"
                          >
                            <option value="CANDIDATE">CANDIDATE</option>
                            <option value="ADMIN">ADMIN</option>
                            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              u.accountStatus === "ACTIVE"
                                ? "bg-[#239B76]/15 text-[#239B76]"
                                : "bg-[#DB5262]/15 text-[#DB5262]"
                            }`}
                          >
                            {u.accountStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-[#78849A]">
                          {u.adminPermissions.length === 0
                            ? "None"
                            : u.adminPermissions
                                .map((p) => `${p.permission}${p.organizationId ? ` (${p.organizationId})` : ""}`)
                                .join(", ")}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {u.accountStatus === "ACTIVE" ? (
                            <ClayButton
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                void runAction(
                                  { action: "set_status", userId: u.id, accountStatus: "DISABLED" },
                                  `Deactivated ${u.email}.`
                                )
                              }
                            >
                              <UserX className="h-3.5 w-3.5" /> Deactivate
                            </ClayButton>
                          ) : (
                            <ClayButton
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                void runAction(
                                  { action: "set_status", userId: u.id, accountStatus: "ACTIVE" },
                                  `Reactivated ${u.email}.`
                                )
                              }
                            >
                              <UserCheck className="h-3.5 w-3.5" /> Activate
                            </ClayButton>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ClayCard>
        </div>
      )}
    </AdminShell>
  );
}
