"use client";

import React, { useMemo, useState } from "react";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import { DrpeProfileDocument, DrpeSection } from "../schemas/drpeSchema";
import { DrpeComponentRenderer, renderDrpeIcon } from "./registry";

const MAX_RENDER_DEPTH = 4;

export function DrpeSectionTree({
  sections,
  depth,
  previewMode,
}: {
  sections: DrpeSection[];
  depth: number;
  previewMode: boolean;
}) {
  if (depth > MAX_RENDER_DEPTH) return null;
  const visibleSections = [...sections]
    .filter((s) => previewMode || s.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      {visibleSections.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`drpe-sec-${section.id}`}
          className={
            depth > 1
              ? "pl-4 border-l-2 border-[#E8EBF3] space-y-3"
              : "space-y-3"
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3
                id={`drpe-sec-${section.id}`}
                className={
                  depth === 1
                    ? "text-base font-extrabold text-[#142B50]"
                    : "text-sm font-bold text-[#142B50]"
                }
              >
                {section.title}
              </h3>
              {section.description && (
                <p className="text-xs text-[#78849A] mt-0.5">{section.description}</p>
              )}
            </div>
            {!section.visible && previewMode && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E6A23C]/15 text-[#E6A23C]">
                Hidden in Public
              </span>
            )}
          </div>

          {section.components.length > 0 && (
            <div className="space-y-3">
              {section.components.map((comp, idx) => (
                <DrpeComponentRenderer
                  key={comp.id ?? `${section.id}-c-${idx}`}
                  component={comp}
                  previewMode={previewMode}
                />
              ))}
            </div>
          )}

          {section.sections && section.sections.length > 0 && (
            <DrpeSectionTree
              sections={section.sections}
              depth={depth + 1}
              previewMode={previewMode}
            />
          )}
        </section>
      ))}
    </div>
  );
}

export function DynamicProfileRenderer({
  document,
  previewMode = false,
  initialTabId,
  activeTabId,
  onTabChange,
}: {
  document: DrpeProfileDocument;
  previewMode?: boolean;
  initialTabId?: string;
  activeTabId?: string;
  onTabChange?: (tabId: string) => void;
}) {
  const tabs = useMemo(
    () =>
      [...document.layout.tabs]
        .filter((t) => previewMode || (t.visible && t.enabled))
        .sort((a, b) => a.order - b.order),
    [document.layout.tabs, previewMode]
  );

  const [selectedTabId, setSelectedTabId] = useState<string>(
    initialTabId ?? tabs[0]?.id ?? ""
  );

  const effectiveTabId = activeTabId ?? selectedTabId;
  const activeTab = tabs.find((t) => t.id === effectiveTabId) ?? tabs[0];

  if (tabs.length === 0) {
    return (
      <ClayCard className="p-8 text-center text-xs text-[#78849A]">
        No visible tabs are configured for this recruitment profile.
      </ClayCard>
    );
  }

  return (
    <div className="space-y-5">
      {previewMode && (
        <div className="px-3.5 py-2 rounded-[14px] bg-[#F0ECFF] border border-[#7357D9]/25 text-xs font-semibold text-[#7357D9] flex items-center justify-between">
          <span>Live DRPE Preview ({document.profile.status})</span>
          <span>Schema v{document.schemaVersion}</span>
        </div>
      )}

      {/* Dynamic Tab Bar */}
      <div
        role="tablist"
        aria-label="Recruitment Profile Sections"
        className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap pb-1"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab?.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSelectedTabId(tab.id);
                onTabChange?.(tab.id);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[14px] text-xs font-bold whitespace-nowrap transition ${
                active
                  ? "bg-[#7357D9] text-white shadow-sm"
                  : "bg-white border border-[#E8EBF3] text-[#78849A] hover:text-[#142B50]"
              } ${(!tab.visible || !tab.enabled) && previewMode ? "opacity-55 border-dashed" : ""}`}
            >
              {renderDrpeIcon(tab.icon, "h-3.5 w-3.5")}
              <span>{tab.title}</span>
              {tab.badge && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-[#F0ECFF] text-[#7357D9]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab && (
        <div role="tabpanel" className="space-y-4">
          {activeTab.sections.length === 0 ? (
            <ClayCard className="p-6 text-center text-xs text-[#78849A]">
              No sections configured in &ldquo;{activeTab.title}&rdquo;.
            </ClayCard>
          ) : (
            <DrpeSectionTree
              sections={activeTab.sections}
              depth={1}
              previewMode={previewMode}
            />
          )}
        </div>
      )}
    </div>
  );
}
