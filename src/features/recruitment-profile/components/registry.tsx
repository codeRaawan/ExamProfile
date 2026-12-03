"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  FolderOpen,
  HeartPulse,
  Info,
  Keyboard,
  Layers,
  ListChecks,
  MapPin,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import { DrpeComponent, isSafeUrl, SupportedLucideIcon } from "../schemas/drpeSchema";

export const DRPE_ICON_MAP: Record<SupportedLucideIcon, React.ComponentType<{ className?: string }>> = {
  "file-text": FileText,
  briefcase: Briefcase,
  users: Users,
  "shield-check": ShieldCheck,
  "list-checks": ListChecks,
  "bar-chart-3": BarChart3,
  calendar: Calendar,
  "folder-open": FolderOpen,
  "heart-pulse": HeartPulse,
  activity: Activity,
  keyboard: Keyboard,
  "map-pin": MapPin,
  award: Award,
  "book-open": BookOpen,
  scale: Scale,
  sparkles: Sparkles,
  info: Info,
  bell: Bell,
  layers: Layers,
  "check-circle-2": CheckCircle2,
  "building-2": Building2,
  compass: Compass,
  clock: Clock,
};

export function renderDrpeIcon(name: string, className = "h-4 w-4") {
  const IconComp = DRPE_ICON_MAP[name as SupportedLucideIcon] ?? FileText;
  return <IconComp className={className} />;
}

function HeroRenderer({ component }: { component: Extract<DrpeComponent, { type: "hero" }> }) {
  return (
    <ClayCard className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-extrabold text-[#142B50]">{component.title}</h3>
        {component.badge && (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F0ECFF] text-[#7357D9]">
            {component.badge}
          </span>
        )}
      </div>
      {component.subtitle && <p className="text-sm text-[#78849A] leading-relaxed">{component.subtitle}</p>}
      {component.highlights && component.highlights.length > 0 && (
        <ul className="grid sm:grid-cols-2 gap-2 pt-1">
          {component.highlights.map((h, i) => (
            <li key={i} className="text-xs font-semibold text-[#17243A] bg-[#F8F9FD] px-3 py-2 rounded-[12px] border border-[#E8EBF3]">
              {h}
            </li>
          ))}
        </ul>
      )}
    </ClayCard>
  );
}

function StatCardsRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "stat_cards" }>;
}) {
  const toneMap: Record<string, string> = {
    default: "text-[#142B50]",
    violet: "text-[#7357D9]",
    success: "text-[#239B76]",
    warning: "text-[#E6A23C]",
    danger: "text-[#DB5262]",
  };
  return (
    <div className="space-y-2.5">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {component.items.map((item, idx) => (
          <ClayCard key={idx} className="p-4">
            <span className="text-[11px] font-semibold text-[#78849A] block">{item.label}</span>
            <span className={`text-lg font-extrabold mt-1 block ${toneMap[item.tone ?? "default"]}`}>
              {typeof item.value === "number" ? item.value.toLocaleString("en-IN") : item.value}
            </span>
            {item.hint && <span className="text-[11px] text-[#78849A] mt-0.5 block">{item.hint}</span>}
          </ClayCard>
        ))}
      </div>
    </div>
  );
}

function TextRenderer({ component }: { component: Extract<DrpeComponent, { type: "text" }> }) {
  return (
    <ClayCard className="space-y-2.5">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      {component.paragraphs.map((p, idx) => (
        <p key={idx} className="text-sm text-[#17243A] leading-relaxed">
          {p}
        </p>
      ))}
    </ClayCard>
  );
}

function TableRenderer({ component }: { component: Extract<DrpeComponent, { type: "table" }> }) {
  return (
    <ClayCard className="p-0 overflow-hidden">
      {component.title && (
        <div className="px-4 py-3 border-b border-[#E8EBF3] bg-[#F8F9FD]">
          <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>
        </div>
      )}
      {component.rows.length === 0 ? (
        <div className="p-6 text-center text-xs text-[#78849A]">
          {component.emptyMessage ?? "No rows available."}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F8F9FD] border-b border-[#E8EBF3] text-[#78849A]">
              <tr>
                {component.columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-2.5 px-3.5 font-bold ${
                      col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EBF3]">
              {component.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#F8F9FD]/60">
                  {component.columns.map((col) => {
                    const raw = row[col.key];
                    let display = raw === null || raw === undefined ? "—" : String(raw);
                    if (typeof raw === "number") {
                      display =
                        col.format === "currency_inr"
                          ? `₹${raw.toLocaleString("en-IN")}`
                          : col.format === "number"
                            ? raw.toLocaleString("en-IN")
                            : String(raw);
                    }
                    return (
                      <td
                        key={col.key}
                        className={`py-2.5 px-3.5 text-[#17243A] ${
                          col.align === "right" ? "text-right font-semibold" : col.align === "center" ? "text-center" : "text-left"
                        }`}
                      >
                        {display}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ClayCard>
  );
}

function DataGridRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "data_grid" }>;
}) {
  return (
    <ClayCard className="space-y-3">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {component.items.map((item, idx) => (
          <div key={idx} className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
            <span className="text-[11px] font-semibold text-[#78849A] block">{item.label}</span>
            <span className="text-sm font-bold text-[#142B50] mt-0.5 block">{String(item.value)}</span>
            {item.subtext && <span className="text-[11px] text-[#78849A]">{item.subtext}</span>}
          </div>
        ))}
      </div>
    </ClayCard>
  );
}

function PostListRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "post_list" }>;
}) {
  return (
    <div className="space-y-3">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      {component.posts.length === 0 ? (
        <ClayCard className="p-6 text-center text-xs text-[#78849A]">No post records configured.</ClayCard>
      ) : (
        <div className="grid md:grid-cols-2 gap-3.5">
          {component.posts.map((post, idx) => (
            <ClayCard key={post.postId ?? idx} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h5 className="text-sm font-extrabold text-[#142B50]">{post.postName}</h5>
                {post.payLevel && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F0ECFF] text-[#7357D9]">
                    {post.payLevel}
                  </span>
                )}
              </div>
              {post.department && <p className="text-xs font-semibold text-[#78849A]">{post.department}</p>}
              {post.summary && <p className="text-xs text-[#17243A] line-clamp-2">{post.summary}</p>}
              <div className="flex items-center justify-between pt-1 text-xs">
                {post.vacancies !== undefined && (
                  <span className="font-bold text-[#239B76]">Vacancies: {String(post.vacancies)}</span>
                )}
                {post.href && isSafeUrl(post.href) && (
                  <Link href={post.href} className="font-bold text-[#7357D9] hover:underline">
                    View Post →
                  </Link>
                )}
              </div>
            </ClayCard>
          ))}
        </div>
      )}
    </div>
  );
}

function AccordionRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "accordion" }>;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(() => {
    const first = component.items.findIndex((i) => i.defaultOpen);
    return first >= 0 ? first : 0;
  });

  return (
    <ClayCard className="space-y-2.5">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      <div className="space-y-2">
        {component.items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.id ?? idx} className="rounded-[14px] border border-[#E8EBF3] bg-[#F8F9FD] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between px-4 py-3 text-left text-xs font-bold text-[#142B50]"
              >
                <span>{item.heading}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="px-4 pb-3 text-xs text-[#17243A] leading-relaxed border-t border-[#E8EBF3] pt-2.5 bg-white">
                  {item.body}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ClayCard>
  );
}

function CategoryBreakdownRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "category_breakdown" }>;
}) {
  return (
    <ClayCard className="space-y-3">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {component.categories.map((c, idx) => (
          <div key={idx} className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3] text-center">
            <span className="text-[11px] font-bold text-[#78849A] block">{c.label ?? c.code}</span>
            <span className="text-base font-extrabold text-[#142B50]">
              {typeof c.count === "number" ? c.count.toLocaleString("en-IN") : c.count}
            </span>
          </div>
        ))}
      </div>
    </ClayCard>
  );
}

function TimelineRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "timeline" }>;
}) {
  return (
    <ClayCard className="space-y-3">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      <div className="space-y-2.5">
        {component.events.map((ev, idx) => (
          <div
            key={idx}
            className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
          >
            <div>
              <p className="text-xs font-bold text-[#142B50]">{ev.label}</p>
              {ev.note && <p className="text-[11px] text-[#78849A]">{ev.note}</p>}
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-[#E8EBF3] text-[#7357D9]">
              {ev.dateText}
            </span>
          </div>
        ))}
      </div>
    </ClayCard>
  );
}

function NoticeRenderer({ component }: { component: Extract<DrpeComponent, { type: "notice" }> }) {
  const tone: Record<string, string> = {
    info: "bg-[#F0ECFF]/60 border-[#7357D9]/30 text-[#142B50]",
    warning: "bg-[#E6A23C]/12 border-[#E6A23C]/35 text-[#142B50]",
    danger: "bg-[#DB5262]/10 border-[#DB5262]/30 text-[#DB5262]",
    success: "bg-[#239B76]/10 border-[#239B76]/30 text-[#239B76]",
  };
  return (
    <div className={`p-4 rounded-[18px] border space-y-1.5 ${tone[component.severity]}`}>
      <div className="flex items-center gap-2 text-xs font-extrabold">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>{component.title}</span>
      </div>
      <p className="text-xs leading-relaxed">{component.message}</p>
      {component.sourceUrl && isSafeUrl(component.sourceUrl) && (
        <a
          href={component.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7357D9] hover:underline"
        >
          Official Reference <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

function DocumentListRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "document_list" }>;
}) {
  return (
    <ClayCard className="space-y-3">
      {component.title && <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>}
      {component.documents.length === 0 ? (
        <p className="text-xs text-[#78849A]">No official documents listed.</p>
      ) : (
        <div className="space-y-2">
          {component.documents.map((doc, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]"
            >
              <div>
                <p className="text-xs font-bold text-[#142B50]">{doc.title}</p>
                <p className="text-[11px] text-[#78849A]">
                  {doc.docType ?? "Document"} {doc.publishedAt ? `· ${doc.publishedAt}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {doc.verificationStatus && <VerificationBadge status={doc.verificationStatus} />}
                {isSafeUrl(doc.url) && (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#7357D9] hover:underline"
                  >
                    Open <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </ClayCard>
  );
}

function ComparisonRenderer({
  component,
}: {
  component: Extract<DrpeComponent, { type: "comparison" }>;
}) {
  return (
    <ClayCard className="p-0 overflow-hidden">
      {component.title && (
        <div className="px-4 py-3 border-b border-[#E8EBF3] bg-[#F8F9FD]">
          <h4 className="text-sm font-bold text-[#142B50]">{component.title}</h4>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-[#F8F9FD] border-b border-[#E8EBF3]">
            <tr>
              <th className="py-2.5 px-3.5 font-bold text-[#78849A]">Criteria</th>
              {component.subjects.map((sub, i) => (
                <th key={i} className="py-2.5 px-3.5 font-bold text-[#142B50]">
                  {sub}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EBF3]">
            {component.criteria.map((c, idx) => (
              <tr key={idx}>
                <td className="py-2.5 px-3.5 font-semibold text-[#142B50]">{c.label}</td>
                {component.subjects.map((_, sIdx) => (
                  <td key={sIdx} className="py-2.5 px-3.5 text-[#17243A]">
                    {c.values[sIdx] !== undefined ? String(c.values[sIdx]) : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ClayCard>
  );
}

type RendererFn = (component: DrpeComponent) => React.ReactNode;

export const DRPE_COMPONENT_REGISTRY: Record<string, RendererFn> = {
  hero: (c) => <HeroRenderer component={c as Extract<DrpeComponent, { type: "hero" }>} />,
  stat_cards: (c) => <StatCardsRenderer component={c as Extract<DrpeComponent, { type: "stat_cards" }>} />,
  text: (c) => <TextRenderer component={c as Extract<DrpeComponent, { type: "text" }>} />,
  table: (c) => <TableRenderer component={c as Extract<DrpeComponent, { type: "table" }>} />,
  data_grid: (c) => <DataGridRenderer component={c as Extract<DrpeComponent, { type: "data_grid" }>} />,
  post_list: (c) => <PostListRenderer component={c as Extract<DrpeComponent, { type: "post_list" }>} />,
  accordion: (c) => <AccordionRenderer component={c as Extract<DrpeComponent, { type: "accordion" }>} />,
  category_breakdown: (c) => (
    <CategoryBreakdownRenderer component={c as Extract<DrpeComponent, { type: "category_breakdown" }>} />
  ),
  timeline: (c) => <TimelineRenderer component={c as Extract<DrpeComponent, { type: "timeline" }>} />,
  notice: (c) => <NoticeRenderer component={c as Extract<DrpeComponent, { type: "notice" }>} />,
  document_list: (c) => (
    <DocumentListRenderer component={c as Extract<DrpeComponent, { type: "document_list" }>} />
  ),
  comparison: (c) => <ComparisonRenderer component={c as Extract<DrpeComponent, { type: "comparison" }>} />,
  nested_sections: (c) => {
    const nc = c as Extract<DrpeComponent, { type: "nested_sections" }>;
    return nc.note ? (
      <p className="text-xs text-[#78849A] italic">{nc.note}</p>
    ) : null;
  },
};

export function DrpeComponentRenderer({
  component,
  previewMode = false,
}: {
  component: DrpeComponent;
  previewMode?: boolean;
}) {
  if (!component.visible && !previewMode) return null;

  const renderer = DRPE_COMPONENT_REGISTRY[component.type];
  if (!renderer) {
    return (
      <ClayCard className="p-4 border-[#E6A23C]/40 bg-[#E6A23C]/10 text-xs text-[#142B50]">
        Unsupported component type &ldquo;{String((component as { type?: string }).type)}&rdquo; (safe fallback).
      </ClayCard>
    );
  }

  return (
    <div className={!component.visible && previewMode ? "opacity-50" : undefined}>
      {renderer(component)}
    </div>
  );
}
