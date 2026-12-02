"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ScrollText, Search } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayCard } from "@/components/ui/ClayPrimitives";

interface AuditRow {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  detail: string;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/drpe/overview")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.recentAuditLogs)) {
          setLogs(data.recentAuditLogs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const actions = useMemo(() => [...new Set(logs.map((l) => l.action))].sort(), [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter(
      (a) =>
        (!actionFilter || a.action === actionFilter) &&
        (!q ||
          `${a.action} ${a.entityType} ${a.entityId} ${a.detail} ${a.actorId}`
            .toLowerCase()
            .includes(q))
    );
  }, [logs, search, actionFilter]);

  return (
    <AdminShell
      title="Audit Logs"
      subtitle="Read-only PostgreSQL audit history across organisations, examinations, DRPE imports, and publishing"
    >
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ScrollText className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">
              Audit Trail ({filtered.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
            >
              <option value="">All Actions</option>
              {actions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
            <div className="relative w-64">
              <Search className="h-4 w-4 text-[#78849A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter audit logs..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[12px]"
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="text-xs text-[#78849A]">No audit records match your filter (sign in as admin to load logs).</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8EBF3] text-[#78849A]">
                  <th className="pb-2">Action</th>
                  <th className="pb-2">Entity</th>
                  <th className="pb-2">Detail</th>
                  <th className="pb-2">User</th>
                  <th className="pb-2 text-right">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EBF3]">
                {filtered.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-2 font-mono font-bold text-[#7357D9]">{log.action}</td>
                    <td className="py-2.5 pr-2 text-[#142B50]">
                      {log.entityType} ({log.entityId})
                    </td>
                    <td className="py-2.5 pr-2 text-[#17243A]">{log.detail}</td>
                    <td className="py-2.5 pr-2 text-[#78849A]">
                      {log.actorId} [{log.actorRole}]
                    </td>
                    <td className="py-2.5 text-right font-mono text-[#78849A]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ClayCard>
    </AdminShell>
  );
}
