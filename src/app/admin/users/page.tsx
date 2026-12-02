"use client";

import React, { useState } from "react";
import { Users } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "EDITOR" | "VERIFIER" | "SUPER_ADMIN";
  active: boolean;
}

export default function AdminUsersPage() {
  const { profile, recordAuditLog } = useExamProfile();
  const [users, setUsers] = useState<ManagedUser[]>([
    {
      id: "u-admin-1",
      name: "Priya Sharma",
      email: "priya.verifier@examprofile.in",
      role: "VERIFIER",
      active: true,
    },
    {
      id: "u-editor-1",
      name: "Rohan Verma",
      email: "rohan.editor@examprofile.in",
      role: "EDITOR",
      active: true,
    },
    {
      id: profile.id,
      name: profile.fullName,
      email: profile.email,
      role: "STUDENT",
      active: true,
    },
  ]);

  const handleRoleChange = (userId: string, nextRole: ManagedUser["role"]) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u)));
    recordAuditLog({
      actorId: profile.email,
      actorRole: "SUPER_ADMIN",
      action: "CHANGE_USER_ROLE",
      entityType: "User",
      entityId: userId,
      detail: `Assigned role ${nextRole}`,
    });
  };

  return (
    <AdminShell
      title="Admin · Users & Role Governance"
      subtitle="Manage student accounts and separate Editor / Verifier / Super Admin permissions"
    >
      <ClayCard className="overflow-x-auto space-y-3">
        <div className="flex items-center gap-2">
          <Users className="h-4.5 w-4.5 text-[#7357D9]" />
          <h2 className="text-base font-bold text-[#142B50]">Account & Role Directory</h2>
        </div>

        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E8EBF3] text-xs text-[#78849A]">
              <th className="pb-2">User</th>
              <th className="pb-2">Role</th>
              <th className="pb-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 pr-3">
                  <p className="font-bold text-[#142B50]">{u.name}</p>
                  <p className="text-xs text-[#78849A]">{u.email}</p>
                </td>
                <td className="py-3 pr-3">
                  <select
                    aria-label={`Role for ${u.name}`}
                    value={u.role}
                    onChange={(e) =>
                      handleRoleChange(u.id, e.target.value as ManagedUser["role"])
                    }
                    className="px-3 py-1.5 text-xs font-semibold bg-[#F8F9FD] border border-[#E8EBF3]"
                  >
                    <option value="STUDENT">STUDENT</option>
                    <option value="EDITOR">EDITOR</option>
                    <option value="VERIFIER">VERIFIER</option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  </select>
                </td>
                <td className="py-3 text-right">
                  <span className="px-2.5 py-1 rounded-full bg-[#239B76]/12 text-[#239B76] text-xs font-semibold">
                    {u.active ? "Active" : "Suspended"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ClayCard>
    </AdminShell>
  );
}
