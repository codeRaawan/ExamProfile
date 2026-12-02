"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ScrollText, Search } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";

export default function AdminAuditLogsPage() {
  const { auditLogs } = useExamProfile();
  const [search, setSearch] = useState("");
  const [dbLogs, setDbLogs] = useState<
    Array<{ id: string; actorId: string; actorRole: string; action: string; entityType: string; entityId: string; detail: string; createdAt: string }>
  >([]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/drpe/overview")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.recentAuditLogs)) {
          setDbLogs(data.recentAuditLogs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const combinedLogs = useMemo(() => {
    const mappedDb = dbLogs.map((d) => ({
      id: d.id,
      actorId: d.actorId,
      actorRole: d.actorRole,
      action: d.action,
      entityType: d.entityType,
      entityId: d.entityId,
      detail: d.detail,
      timestamp: d.createdAt,
    }));
    return [...mappedDb, ...auditLogs];
  }, [dbLogs, auditLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedLogs.filter(
      (a) =>
        !q ||
        `${a.action} ${a.entityType} ${a.entityId} ${a.detail} ${a.actorId}`
          .toLowerCase()
          .includes(q)
    );
  }, [combinedLogs, search]);

  return (
    <AdminShell
      title="Admin · Audit Logs"
      subtitle="Immutable trail of organisation, examination, recruitment, import, and publishing actions"
    >
      <ClayCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ScrollText className="h-4.5 w-4.5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">
              Audit Trail ({filtered.length})
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter audit logs..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9FD] border border-[#E8EBF3]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8EBF3] text-[#78849A]">
                <th className="pb-2">Action</th>
                <th className="pb-2">Entity</th>
                <th className="pb-2">Detail</th>
                <th className="pb-2">Actor</th>
                <th className="pb-2 text-right">Timestamp</th>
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
                    {log.timestamp.slice(0, 19).replace("T", " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ClayCard>
    </AdminShell>
  );
}
