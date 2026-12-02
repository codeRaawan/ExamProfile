"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import {
  migrateCmsDocumentToLatest,
  SCHEMA_MIGRATION_HISTORY,
  SUPPORTED_SCHEMA_VERSIONS,
} from "@/lib/cms/schema";
import { RECRUITMENT_TEMPLATES } from "@/lib/cms/templates";

export default function StudioSchemasPage() {
  const [legacyInput, setLegacyInput] = useState(() =>
    JSON.stringify(
      {
        ...RECRUITMENT_TEMPLATES[0].exampleJson,
        schema_version: "1.0",
        workflow_state: undefined,
        syllabus: undefined,
      },
      null,
      2
    )
  );
  const [migratedOutput, setMigratedOutput] = useState<string>("");
  const [steps, setSteps] = useState<string[]>([]);

  const handleMigrate = () => {
    try {
      const parsed = JSON.parse(legacyInput) as Record<string, unknown>;
      const res = migrateCmsDocumentToLatest(parsed);
      setMigratedOutput(JSON.stringify(res.migrated, null, 2));
      setSteps(res.appliedSteps);
    } catch {
      setSteps(["Invalid JSON input."]);
    }
  };

  return (
    <StudioShell
      title="Studio · Schema Versions & Migrations"
      subtitle="Explicit versioned schema history (1.0 → 1.1 → 2.0) with deterministic migration runner"
    >
      <div className="grid sm:grid-cols-3 gap-4">
        {SUPPORTED_SCHEMA_VERSIONS.map((v) => (
          <ClayCard key={v} className="p-4">
            <span className="text-xs text-[#78849A] block">Supported Schema</span>
            <span className="text-xl font-bold text-[#7357D9]">v{v}</span>
          </ClayCard>
        ))}
      </div>

      <ClayCard className="space-y-3">
        <h2 className="text-base font-bold text-[#142B50]">Migration History</h2>
        <div className="space-y-2.5 text-xs">
          {SCHEMA_MIGRATION_HISTORY.map((m) => (
            <div
              key={`${m.fromVersion}-${m.toVersion}`}
              className="p-3.5 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
            >
              <p className="font-bold text-[#142B50]">
                v{m.fromVersion} → v{m.toVersion}: {m.description}
              </p>
              <ul className="list-disc pl-5 text-[#78849A] mt-1">
                {m.changes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </ClayCard>

      <ClayCard className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#142B50]">Test Legacy JSON Migration</h2>
          <ClayButton variant="primary" size="sm" onClick={handleMigrate}>
            Migrate to v2.0 <ArrowRight className="h-3.5 w-3.5" />
          </ClayButton>
        </div>

        {steps.length > 0 && (
          <div className="p-2.5 rounded-[12px] bg-[#F0ECFF] text-[#7357D9] text-xs font-semibold">
            {steps.join(" | ")}
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-4">
          <textarea
            rows={12}
            value={legacyInput}
            onChange={(e) => setLegacyInput(e.target.value)}
            className="w-full p-3 text-xs font-mono bg-[#0C1C35] text-[#F0ECFF] rounded-[14px]"
          />
          <textarea
            rows={12}
            readOnly
            value={migratedOutput}
            placeholder="Migrated v2.0 JSON will appear here..."
            className="w-full p-3 text-xs font-mono bg-[#F8F9FD] text-[#142B50] border border-[#E8EBF3] rounded-[14px]"
          />
        </div>
      </ClayCard>
    </StudioShell>
  );
}
