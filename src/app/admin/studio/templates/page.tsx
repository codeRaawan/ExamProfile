"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Download, Eye, FileCode2 } from "lucide-react";
import { StudioShell } from "@/components/layout/StudioShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { RECRUITMENT_TEMPLATES, RecruitmentTemplate } from "@/lib/cms/templates";

export default function StudioTemplatesPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<RecruitmentTemplate>(RECRUITMENT_TEMPLATES[0]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (tpl: RecruitmentTemplate) => {
    await navigator.clipboard.writeText(JSON.stringify(tpl.exampleJson, null, 2));
    setCopiedId(tpl.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownload = (tpl: RecruitmentTemplate) => {
    const blob = new Blob([JSON.stringify(tpl.exampleJson, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tpl.id}-v${tpl.schemaVersion}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenInEditor = (tpl: RecruitmentTemplate) => {
    router.push(`/admin/studio/editor?template=${tpl.id}`);
  };

  return (
    <StudioShell
      title="Studio · Template Library"
      subtitle="10 base-extended JSON templates with required fields, constraints, and version history"
    >
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-3">
          {RECRUITMENT_TEMPLATES.map((tpl) => {
            const active = selected.id === tpl.id;
            return (
              <ClayCard
                key={tpl.id}
                onClick={() => setSelected(tpl)}
                className={`p-4 cursor-pointer transition space-y-2 ${
                  active ? "clay-inset-violet border-[#7357D9]/40" : "hover:border-[#7357D9]/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[#142B50]">{tpl.name}</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#E8EBF3] text-[#7357D9]">
                    v{tpl.schemaVersion} · {tpl.entityType}
                  </span>
                </div>
                <p className="text-xs text-[#78849A]">{tpl.description}</p>
              </ClayCard>
            );
          })}
        </div>

        <ClayCard className="lg:col-span-7 space-y-4 sticky top-24">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#142B50]">{selected.name}</h2>
              <p className="text-xs font-mono text-[#78849A]">
                ID: {selected.id} · Schema v{selected.schemaVersion}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ClayButton variant="secondary" size="sm" onClick={() => handleCopy(selected)}>
                <Copy className="h-3.5 w-3.5" />
                {copiedId === selected.id ? "Copied" : "Copy JSON"}
              </ClayButton>
              <ClayButton variant="secondary" size="sm" onClick={() => handleDownload(selected)}>
                <Download className="h-3.5 w-3.5" /> Download
              </ClayButton>
              <ClayButton variant="primary" size="sm" onClick={() => handleOpenInEditor(selected)}>
                <FileCode2 className="h-3.5 w-3.5" /> Load in Editor
              </ClayButton>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <p className="font-bold text-[#142B50] mb-1">Required Fields</p>
              <p className="font-mono text-[11px] text-[#78849A]">
                {selected.requiredFields.join(", ")}
              </p>
            </div>
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <p className="font-bold text-[#142B50] mb-1">Supported Modules</p>
              <p className="text-[#7357D9] font-semibold">
                {selected.supportedModules.join(" · ")}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#142B50]">
              <Eye className="h-3.5 w-3.5 text-[#7357D9]" /> Example JSON Preview
            </div>
            <pre className="p-3.5 rounded-[14px] bg-[#0C1C35] text-[#F0ECFF] text-[11px] font-mono overflow-x-auto max-h-80">
              {JSON.stringify(selected.exampleJson, null, 2)}
            </pre>
          </div>
        </ClayCard>
      </div>
    </StudioShell>
  );
}
