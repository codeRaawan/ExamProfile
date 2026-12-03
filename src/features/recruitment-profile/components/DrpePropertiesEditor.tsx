"use client";

import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { ClayButton } from "@/components/ui/ClayPrimitives";
import {
  DrpeComponent,
  DrpeSection,
  DrpeTab,
  SUPPORTED_LUCIDE_ICONS,
  SupportedLucideIcon,
} from "../schemas/drpeSchema";
import {
  addTableColumn,
  addTableRow,
  deleteTableColumn,
  deleteTableRow,
  moveTableRow,
  renameTableColumn,
  updateTableCell,
} from "../lib/visualTabEditor";

const inputClass =
  "w-full px-2.5 py-1.5 text-xs bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px] text-[#142B50] focus:outline-none focus:border-[#7357D9]";

interface DrpePropertiesEditorProps {
  tab: DrpeTab | null;
  section: DrpeSection | null;
  component: DrpeComponent | null;
  componentIndex: number | null;
  slugError: string | null;
  onUpdateTab: (
    patch: Partial<
      Pick<DrpeTab, "title" | "slug" | "icon" | "description" | "badge" | "visible" | "enabled">
    >
  ) => void;
  onUpdateSection: (
    patch: Partial<Pick<DrpeSection, "title" | "description" | "visible" | "sourceRef" | "verificationStatus">>
  ) => void;
  onUpdateComponent: (updated: DrpeComponent) => void;
}

function ComponentSpecificForm({
  component,
  onChange,
}: {
  component: DrpeComponent;
  onChange: (next: DrpeComponent) => void;
}) {
  const commonHeader = (
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E8EBF3]">
      <span className="text-[11px] font-bold uppercase tracking-wide text-[#7357D9]">
        Type: {component.type}
      </span>
      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#142B50] cursor-pointer">
        <input
          type="checkbox"
          checked={component.visible}
          onChange={(e) => onChange({ ...component, visible: e.target.checked })}
        />
        Visible
      </label>
    </div>
  );

  switch (component.type) {
    case "text":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Block Title (optional)</span>
            <input
              aria-label="Text block title"
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#142B50]">Paragraphs</span>
              <ClayButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onChange({ ...component, paragraphs: [...component.paragraphs, ""] })
                }
              >
                <Plus className="h-3 w-3" /> Paragraph
              </ClayButton>
            </div>
            {component.paragraphs.map((p, idx) => (
              <div key={idx} className="flex gap-1.5 items-start">
                <textarea
                  aria-label={`Paragraph ${idx + 1}`}
                  rows={3}
                  value={p}
                  onChange={(e) => {
                    const next = [...component.paragraphs];
                    next[idx] = e.target.value;
                    onChange({ ...component, paragraphs: next });
                  }}
                  className={inputClass}
                />
                {component.paragraphs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove paragraph ${idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...component,
                        paragraphs: component.paragraphs.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 text-[#DB5262] hover:bg-[#DB5262]/10 rounded-[8px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      );

    case "hero":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Headline Title</span>
            <input
              aria-label="Hero title"
              value={component.title}
              onChange={(e) => onChange({ ...component, title: e.target.value })}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Subtitle</span>
            <textarea
              aria-label="Hero subtitle"
              rows={2}
              value={component.subtitle ?? ""}
              onChange={(e) => onChange({ ...component, subtitle: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Badge</span>
            <input
              aria-label="Hero badge"
              value={component.badge ?? ""}
              onChange={(e) => onChange({ ...component, badge: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#142B50]">Highlights</span>
              <ClayButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onChange({
                    ...component,
                    highlights: [...(component.highlights ?? []), "New highlight"],
                  })
                }
              >
                <Plus className="h-3 w-3" /> Highlight
              </ClayButton>
            </div>
            {(component.highlights ?? []).map((h, idx) => (
              <div key={idx} className="flex gap-1.5">
                <input
                  aria-label={`Highlight ${idx + 1}`}
                  value={h}
                  onChange={(e) => {
                    const next = [...(component.highlights ?? [])];
                    next[idx] = e.target.value;
                    onChange({ ...component, highlights: next });
                  }}
                  className={inputClass}
                />
                <button
                  type="button"
                  aria-label={`Remove highlight ${idx + 1}`}
                  onClick={() =>
                    onChange({
                      ...component,
                      highlights: (component.highlights ?? []).filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1.5 text-[#DB5262] hover:bg-[#DB5262]/10 rounded-[8px]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      );

    case "table":
      return (
        <div className="space-y-3">
          {commonHeader}
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[#142B50]">Table Title</span>
              <input
                aria-label="Table title"
                value={component.title ?? ""}
                onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[#142B50]">Empty Message</span>
              <input
                aria-label="Table empty message"
                value={component.emptyMessage ?? ""}
                onChange={(e) =>
                  onChange({ ...component, emptyMessage: e.target.value || undefined })
                }
                className={inputClass}
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#142B50]">
                Columns ({component.columns.length})
              </span>
              <ClayButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => onChange(addTableColumn(component))}
              >
                <Plus className="h-3 w-3" /> Column
              </ClayButton>
            </div>
            <div className="space-y-1.5">
              {component.columns.map((col, colIdx) => (
                <div key={col.key} className="grid grid-cols-12 gap-1.5 items-center">
                  <input
                    aria-label={`Column ${colIdx + 1} label`}
                    value={col.label}
                    onChange={(e) => onChange(renameTableColumn(component, colIdx, e.target.value))}
                    className={`${inputClass} col-span-6`}
                    placeholder="Header label"
                  />
                  <select
                    aria-label={`Column ${colIdx + 1} format`}
                    value={col.format}
                    onChange={(e) => {
                      const columns = component.columns.map((c, i) =>
                        i === colIdx
                          ? {
                              ...c,
                              format: e.target.value as "text" | "number" | "currency_inr" | "date",
                            }
                          : c
                      );
                      onChange({ ...component, columns });
                    }}
                    className={`${inputClass} col-span-4`}
                  >
                    <option value="text">text</option>
                    <option value="number">number</option>
                    <option value="currency_inr">INR</option>
                    <option value="date">date</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Delete column ${colIdx + 1}`}
                    disabled={component.columns.length <= 1}
                    onClick={() => onChange(deleteTableColumn(component, colIdx))}
                    className="col-span-2 p-1.5 text-[#DB5262] disabled:opacity-40 hover:bg-[#DB5262]/10 rounded-[8px] flex justify-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#142B50]">
                Rows ({component.rows.length})
              </span>
              <ClayButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => onChange(addTableRow(component))}
              >
                <Plus className="h-3 w-3" /> Row
              </ClayButton>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {component.rows.map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className="p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#78849A]">
                    <span>Row {rowIdx + 1}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move row ${rowIdx + 1} up`}
                        onClick={() => onChange(moveTableRow(component, rowIdx, -1))}
                        className="p-0.5 hover:bg-white rounded"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move row ${rowIdx + 1} down`}
                        onClick={() => onChange(moveTableRow(component, rowIdx, 1))}
                        className="p-0.5 hover:bg-white rounded"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete row ${rowIdx + 1}`}
                        onClick={() => onChange(deleteTableRow(component, rowIdx))}
                        className="p-0.5 text-[#DB5262] hover:bg-white rounded"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {component.columns.map((col) => (
                      <label key={col.key} className="space-y-0.5">
                        <span className="text-[10px] font-semibold text-[#78849A] block truncate">
                          {col.label}
                        </span>
                        <input
                          aria-label={`Row ${rowIdx + 1} ${col.label}`}
                          value={String(row[col.key] ?? "")}
                          onChange={(e) =>
                            onChange(updateTableCell(component, rowIdx, col.key, e.target.value))
                          }
                          className={inputClass}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "notice":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Notice Title</span>
            <input
              aria-label="Notice title"
              value={component.title}
              onChange={(e) => onChange({ ...component, title: e.target.value })}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Message</span>
            <textarea
              aria-label="Notice message"
              rows={3}
              value={component.message}
              onChange={(e) => onChange({ ...component, message: e.target.value })}
              className={inputClass}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[#142B50]">Severity</span>
              <select
                aria-label="Notice severity"
                value={component.severity}
                onChange={(e) =>
                  onChange({
                    ...component,
                    severity: e.target.value as "info" | "warning" | "danger" | "success",
                  })
                }
                className={inputClass}
              >
                <option value="info">info</option>
                <option value="warning">warning</option>
                <option value="danger">danger</option>
                <option value="success">success</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[#142B50]">Source URL (optional)</span>
              <input
                aria-label="Notice source URL"
                value={component.sourceUrl ?? ""}
                onChange={(e) =>
                  onChange({ ...component, sourceUrl: e.target.value || undefined })
                }
                className={inputClass}
              />
            </label>
          </div>
        </div>
      );

    case "stat_cards":
    case "data_grid":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              aria-label="Component title"
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#142B50]">
              Items ({component.items.length})
            </span>
            <ClayButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                if (component.type === "stat_cards") {
                  onChange({
                    ...component,
                    items: [...component.items, { label: "Metric", value: "0", tone: "default" }],
                  });
                } else {
                  onChange({
                    ...component,
                    items: [...component.items, { label: "Field", value: "Value" }],
                  });
                }
              }}
            >
              <Plus className="h-3 w-3" /> Item
            </ClayButton>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {component.items.map((item, idx) => (
              <div key={idx} className="p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    aria-label={`Item ${idx + 1} label`}
                    value={item.label}
                    onChange={(e) => {
                      const next = [...component.items];
                      next[idx] = { ...next[idx], label: e.target.value };
                      onChange({ ...component, items: next } as DrpeComponent);
                    }}
                    className={inputClass}
                    placeholder="Label"
                  />
                  <input
                    aria-label={`Item ${idx + 1} value`}
                    value={String(item.value)}
                    onChange={(e) => {
                      const next = [...component.items];
                      next[idx] = { ...next[idx], value: e.target.value };
                      onChange({ ...component, items: next } as DrpeComponent);
                    }}
                    className={inputClass}
                    placeholder="Value"
                  />
                </div>
                {component.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = component.items.filter((_, i) => i !== idx);
                      onChange({ ...component, items: next } as DrpeComponent);
                    }}
                    className="text-[10px] font-bold text-[#DB5262]"
                  >
                    Remove item
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      );

    case "accordion":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#142B50]">Items ({component.items.length})</span>
            <ClayButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                onChange({
                  ...component,
                  items: [...component.items, { heading: "New Question", body: "Answer details." }],
                })
              }
            >
              <Plus className="h-3 w-3" /> Item
            </ClayButton>
          </div>
          {component.items.map((item, idx) => (
            <div key={idx} className="p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-1.5">
              <input
                value={item.heading}
                onChange={(e) => {
                  const next = [...component.items];
                  next[idx] = { ...next[idx], heading: e.target.value };
                  onChange({ ...component, items: next });
                }}
                className={inputClass}
                placeholder="Heading"
              />
              <textarea
                rows={2}
                value={item.body}
                onChange={(e) => {
                  const next = [...component.items];
                  next[idx] = { ...next[idx], body: e.target.value };
                  onChange({ ...component, items: next });
                }}
                className={inputClass}
                placeholder="Body"
              />
            </div>
          ))}
        </div>
      );

    case "timeline":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#142B50]">Events ({component.events.length})</span>
            <ClayButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                onChange({
                  ...component,
                  events: [...component.events, { label: "Milestone", dateText: "TBD", status: "upcoming" }],
                })
              }
            >
              <Plus className="h-3 w-3" /> Event
            </ClayButton>
          </div>
          {component.events.map((ev, idx) => (
            <div key={idx} className="p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] grid grid-cols-2 gap-1.5">
              <input
                value={ev.label}
                onChange={(e) => {
                  const events = [...component.events];
                  events[idx] = { ...events[idx], label: e.target.value };
                  onChange({ ...component, events });
                }}
                className={inputClass}
                placeholder="Event label"
              />
              <input
                value={ev.dateText}
                onChange={(e) => {
                  const events = [...component.events];
                  events[idx] = { ...events[idx], dateText: e.target.value };
                  onChange({ ...component, events });
                }}
                className={inputClass}
                placeholder="Date"
              />
            </div>
          ))}
        </div>
      );

    case "category_breakdown":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          {component.categories.map((cat, idx) => (
            <div key={idx} className="grid grid-cols-3 gap-1.5">
              <input
                value={cat.code}
                onChange={(e) => {
                  const categories = [...component.categories];
                  categories[idx] = { ...categories[idx], code: e.target.value };
                  onChange({ ...component, categories });
                }}
                className={inputClass}
                placeholder="Code"
              />
              <input
                value={cat.label ?? ""}
                onChange={(e) => {
                  const categories = [...component.categories];
                  categories[idx] = { ...categories[idx], label: e.target.value || undefined };
                  onChange({ ...component, categories });
                }}
                className={inputClass}
                placeholder="Label"
              />
              <input
                value={String(cat.count)}
                onChange={(e) => {
                  const categories = [...component.categories];
                  categories[idx] = { ...categories[idx], count: e.target.value };
                  onChange({ ...component, categories });
                }}
                className={inputClass}
                placeholder="Count"
              />
            </div>
          ))}
        </div>
      );

    case "document_list":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          {component.documents.map((doc, idx) => (
            <div key={idx} className="p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-1.5">
              <input
                value={doc.title}
                onChange={(e) => {
                  const documents = [...component.documents];
                  documents[idx] = { ...documents[idx], title: e.target.value };
                  onChange({ ...component, documents });
                }}
                className={inputClass}
                placeholder="Document title"
              />
              <input
                value={doc.url}
                onChange={(e) => {
                  const documents = [...component.documents];
                  documents[idx] = { ...documents[idx], url: e.target.value };
                  onChange({ ...component, documents });
                }}
                className={inputClass}
                placeholder="https://..."
              />
            </div>
          ))}
        </div>
      );

    case "post_list":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          {component.posts.map((p, idx) => (
            <div key={idx} className="p-2 rounded-[10px] bg-[#F8F9FD] border border-[#E8EBF3] grid grid-cols-2 gap-1.5">
              <input
                value={p.postName}
                onChange={(e) => {
                  const posts = [...component.posts];
                  posts[idx] = { ...posts[idx], postName: e.target.value };
                  onChange({ ...component, posts });
                }}
                className={inputClass}
                placeholder="Post name"
              />
              <input
                value={p.department ?? ""}
                onChange={(e) => {
                  const posts = [...component.posts];
                  posts[idx] = { ...posts[idx], department: e.target.value || undefined };
                  onChange({ ...component, posts });
                }}
                className={inputClass}
                placeholder="Department"
              />
            </div>
          ))}
        </div>
      );

    case "comparison":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <p className="text-[11px] text-[#78849A]">
            Subjects: {component.subjects.join(" vs ")} ({component.criteria.length} criteria)
          </p>
        </div>
      );

    case "nested_sections":
      return (
        <div className="space-y-3">
          {commonHeader}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Title</span>
            <input
              value={component.title ?? ""}
              onChange={(e) => onChange({ ...component, title: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Note</span>
            <input
              value={component.note ?? ""}
              onChange={(e) => onChange({ ...component, note: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
        </div>
      );
  }
}

export function DrpePropertiesEditor({
  tab,
  section,
  component,
  componentIndex,
  slugError,
  onUpdateTab,
  onUpdateSection,
  onUpdateComponent,
}: DrpePropertiesEditorProps) {
  if (!tab) {
    return (
      <div className="p-4 rounded-[12px] bg-[#F8F9FD] border border-[#E8EBF3] text-xs text-[#78849A]">
        Select a tab in the left panel to edit its properties.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Tab Properties */}
      <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold text-[#142B50]">Tab Properties</h4>
          <span className="text-[10px] font-mono text-[#78849A]">#{tab.id}</span>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-[#142B50]">Tab Title</span>
          <input
            aria-label="Tab Title"
            value={tab.title}
            onChange={(e) => onUpdateTab({ title: e.target.value })}
            className={inputClass}
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Tab Slug</span>
            <input
              aria-label="Tab Slug"
              value={tab.slug}
              onChange={(e) => onUpdateTab({ slug: e.target.value })}
              className={inputClass}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Icon</span>
            <select
              aria-label="Tab Icon"
              value={tab.icon}
              onChange={(e) => onUpdateTab({ icon: e.target.value as SupportedLucideIcon })}
              className={inputClass}
            >
              {SUPPORTED_LUCIDE_ICONS.map((icon) => (
                <option key={icon} value={icon}>
                  {icon}
                </option>
              ))}
            </select>
          </label>
        </div>

        {slugError && (
          <p className="text-[11px] font-semibold text-[#DB5262]" role="alert">
            {slugError}
          </p>
        )}

        <div className="flex items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#142B50] cursor-pointer">
            <input
              type="checkbox"
              checked={tab.visible}
              onChange={(e) => onUpdateTab({ visible: e.target.checked })}
            />
            Visible
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#142B50] cursor-pointer">
            <input
              type="checkbox"
              checked={tab.enabled}
              onChange={(e) => onUpdateTab({ enabled: e.target.checked })}
            />
            Enabled
          </label>
        </div>
      </div>

      {/* Section Properties */}
      {section && (
        <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold text-[#142B50]">Section Properties</h4>
            <span className="text-[10px] font-mono text-[#78849A]">#{section.id}</span>
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Section Title</span>
            <input
              aria-label="Section Title"
              value={section.title}
              onChange={(e) => onUpdateSection({ title: e.target.value })}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#142B50]">Description (optional)</span>
            <input
              aria-label="Section Description"
              value={section.description ?? ""}
              onChange={(e) => onUpdateSection({ description: e.target.value || undefined })}
              className={inputClass}
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#142B50] cursor-pointer">
            <input
              type="checkbox"
              checked={section.visible}
              onChange={(e) => onUpdateSection({ visible: e.target.checked })}
            />
            Section Visible
          </label>
        </div>
      )}

      {/* Component Properties */}
      {component && componentIndex !== null && (
        <div className="p-3 rounded-[14px] bg-white border border-[#7357D9]/30 space-y-2.5">
          <h4 className="text-xs font-extrabold text-[#142B50]">
            Component #{componentIndex + 1} Editor
          </h4>
          <ComponentSpecificForm component={component} onChange={onUpdateComponent} />
        </div>
      )}
    </div>
  );
}
