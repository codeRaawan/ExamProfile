import {
  DrpeComponent,
  DrpeComponentType,
  DrpeProfileDocument,
  DrpeSection,
  DrpeTab,
} from "../schemas/drpeSchema";

/**
 * Normalizes a human-readable label into a valid DRPE ID/slug (`^[a-z0-9][a-z0-9-_]*$`).
 */
export function normalizeDrpeSlug(input: string, fallback = "custom-item"): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
  if (!cleaned || !/^[a-z0-9]/.test(cleaned)) {
    return fallback;
  }
  return cleaned.slice(0, 80);
}

/**
 * Generates a unique ID (and optionally unique slug) not colliding with existing sets.
 */
export function generateUniqueId(base: string, existingIds: Set<string>): string {
  const normalized = normalizeDrpeSlug(base, "item");
  if (!existingIds.has(normalized)) return normalized;
  let counter = 2;
  while (existingIds.has(`${normalized}-${counter}`)) {
    counter += 1;
  }
  return `${normalized}-${counter}`;
}

export function collectAllSectionIds(doc: DrpeProfileDocument): Set<string> {
  const ids = new Set<string>();
  const walk = (sections: DrpeSection[]) => {
    for (const sec of sections) {
      ids.add(sec.id);
      if (sec.sections?.length) walk(sec.sections);
    }
  };
  for (const tab of doc.layout.tabs) {
    walk(tab.sections);
  }
  return ids;
}

export function createDefaultComponent(type: DrpeComponentType): DrpeComponent {
  switch (type) {
    case "hero":
      return {
        type: "hero",
        title: "Section Headline",
        subtitle: "Summary details",
        highlights: [],
        visible: true,
      };
    case "stat_cards":
      return {
        type: "stat_cards",
        title: "Key Metrics",
        items: [{ label: "Total", value: "TBD", tone: "violet" }],
        visible: true,
      };
    case "text":
      return {
        type: "text",
        title: "Information",
        paragraphs: ["Add official details here."],
        visible: true,
      };
    case "table":
      return {
        type: "table",
        title: "Dynamic Table",
        columns: [
          { key: "col_1", label: "Criteria", align: "left", format: "text" },
          { key: "col_2", label: "Value", align: "left", format: "text" },
        ],
        rows: [{ col_1: "Sample Item", col_2: "Details" }],
        emptyMessage: "No records available.",
        visible: true,
      };
    case "data_grid":
      return {
        type: "data_grid",
        title: "Key Details",
        items: [{ label: "Attribute", value: "Value" }],
        visible: true,
      };
    case "post_list":
      return {
        type: "post_list",
        title: "Posts",
        posts: [{ postName: "Sample Post", department: "Department", payLevel: "Level 7" }],
        visible: true,
      };
    case "accordion":
      return {
        type: "accordion",
        title: "Frequently Asked Questions",
        items: [{ heading: "Question 1", body: "Detailed answer." }],
        visible: true,
      };
    case "category_breakdown":
      return {
        type: "category_breakdown",
        title: "Category Breakdown",
        categories: [{ code: "UR", label: "Unreserved", count: "TBD" }],
        visible: true,
      };
    case "timeline":
      return {
        type: "timeline",
        title: "Schedule Timeline",
        events: [{ label: "Notification Release", dateText: "TBD", status: "upcoming" }],
        visible: true,
      };
    case "notice":
      return {
        type: "notice",
        title: "Official Notice",
        message: "Verify details against the official notification PDF.",
        severity: "info",
        visible: true,
      };
    case "document_list":
      return {
        type: "document_list",
        title: "Official Documents",
        documents: [
          {
            title: "Official Notification",
            docType: "PDF",
            url: "https://ssc.gov.in",
            verificationStatus: "UNVERIFIED",
          },
        ],
        visible: true,
      };
    case "comparison":
      return {
        type: "comparison",
        title: "Comparison",
        subjects: ["Option A", "Option B"],
        criteria: [{ label: "Parameter", values: ["Value A", "Value B"] }],
        visible: true,
      };
    case "nested_sections":
      return {
        type: "nested_sections",
        title: "Nested Sub-Sections",
        note: "Nested sub-sections container",
        visible: true,
      };
  }
}

// --- Tab Operations ---

export function createCustomTab(doc: DrpeProfileDocument): {
  doc: DrpeProfileDocument;
  createdTab: DrpeTab;
} {
  const next = structuredClone(doc);
  const existingTabIds = new Set(next.layout.tabs.map((t) => t.id));
  const existingSlugs = new Set(next.layout.tabs.map((t) => t.slug));
  const existingSectionIds = collectAllSectionIds(next);

  const id = generateUniqueId("custom-tab", existingTabIds);
  const slug = generateUniqueId(id, existingSlugs);
  const secId = generateUniqueId(`${id}-sec-1`, existingSectionIds);
  const maxOrder = next.layout.tabs.reduce((m, t) => Math.max(m, t.order), 0);

  const createdTab: DrpeTab = {
    id,
    title: "Custom Tab",
    slug,
    icon: "sparkles",
    order: maxOrder + 1,
    visible: true,
    enabled: true,
    sections: [
      {
        id: secId,
        title: "New Section",
        order: 1,
        visible: true,
        components: [createDefaultComponent("text")],
      },
    ],
  };

  next.layout.tabs.push(createdTab);
  return { doc: next, createdTab };
}

export function updateTabProps(
  doc: DrpeProfileDocument,
  tabId: string,
  patch: Partial<Pick<DrpeTab, "title" | "slug" | "icon" | "description" | "badge" | "visible" | "enabled">>
): { doc: DrpeProfileDocument; error?: string } {
  if (patch.slug !== undefined) {
    const trimmedSlug = patch.slug.trim();
    if (!/^[a-z0-9][a-z0-9-_]*$/i.test(trimmedSlug)) {
      return {
        doc,
        error: "Slug must start with a letter/digit and contain only letters, digits, '-' or '_'.",
      };
    }
    const duplicate = doc.layout.tabs.some(
      (t) => t.id !== tabId && t.slug.toLowerCase() === trimmedSlug.toLowerCase()
    );
    if (duplicate) {
      return {
        doc,
        error: `Slug "${trimmedSlug}" is already used by another tab in this profile.`,
      };
    }
  }

  const next = structuredClone(doc);
  const target = next.layout.tabs.find((t) => t.id === tabId);
  if (!target) return { doc, error: `Tab "${tabId}" not found.` };

  Object.assign(target, patch);
  return { doc: next };
}

export function moveTab(doc: DrpeProfileDocument, tabId: string, dir: -1 | 1): DrpeProfileDocument {
  const next = structuredClone(doc);
  const sorted = [...next.layout.tabs].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((t) => t.id === tabId);
  const swapIdx = idx + dir;
  if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return doc;
  const tmp = sorted[idx];
  sorted[idx] = sorted[swapIdx];
  sorted[swapIdx] = tmp;
  next.layout.tabs = sorted.map((t, i) => ({ ...t, order: i + 1 }));
  return next;
}

export function duplicateTab(doc: DrpeProfileDocument, tabId: string): {
  doc: DrpeProfileDocument;
  duplicatedTab: DrpeTab | null;
} {
  const next = structuredClone(doc);
  const source = next.layout.tabs.find((t) => t.id === tabId);
  if (!source) return { doc, duplicatedTab: null };

  const existingTabIds = new Set(next.layout.tabs.map((t) => t.id));
  const existingSlugs = new Set(next.layout.tabs.map((t) => t.slug));
  const existingSectionIds = collectAllSectionIds(next);

  const newTabId = generateUniqueId(`${source.id}-copy`, existingTabIds);
  const newSlug = generateUniqueId(`${source.slug}-copy`, existingSlugs);

  const cloneSections = (sections: DrpeSection[]): DrpeSection[] =>
    sections.map((sec) => {
      const nextSecId = generateUniqueId(`${newTabId}-${sec.id}`, existingSectionIds);
      existingSectionIds.add(nextSecId);
      return {
        ...structuredClone(sec),
        id: nextSecId,
        sections: sec.sections ? cloneSections(sec.sections) : undefined,
      };
    });

  const maxOrder = next.layout.tabs.reduce((m, t) => Math.max(m, t.order), 0);
  const duplicatedTab: DrpeTab = {
    ...structuredClone(source),
    id: newTabId,
    slug: newSlug,
    title: `${source.title} (Copy)`.slice(0, 80),
    order: maxOrder + 1,
    sections: cloneSections(source.sections),
  };

  next.layout.tabs.push(duplicatedTab);
  return { doc: next, duplicatedTab };
}

export function deleteTab(doc: DrpeProfileDocument, tabId: string): {
  doc: DrpeProfileDocument;
  nextSelectedTabId: string;
} {
  if (doc.layout.tabs.length <= 1) {
    return { doc, nextSelectedTabId: doc.layout.tabs[0]?.id ?? "" };
  }
  const next = structuredClone(doc);
  next.layout.tabs = next.layout.tabs
    .filter((t) => t.id !== tabId)
    .sort((a, b) => a.order - b.order)
    .map((t, idx) => ({ ...t, order: idx + 1 }));
  return { doc: next, nextSelectedTabId: next.layout.tabs[0]?.id ?? "" };
}

// --- Section Operations ---

export function addSectionToTab(doc: DrpeProfileDocument, tabId: string): {
  doc: DrpeProfileDocument;
  createdSection: DrpeSection | null;
} {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  if (!tab) return { doc, createdSection: null };

  const existingSecIds = collectAllSectionIds(next);
  const secId = generateUniqueId(`${tab.id}-sec`, existingSecIds);
  const maxOrder = tab.sections.reduce((m, s) => Math.max(m, s.order), 0);

  const createdSection: DrpeSection = {
    id: secId,
    title: `Section ${tab.sections.length + 1}`,
    order: maxOrder + 1,
    visible: true,
    components: [],
  };
  tab.sections.push(createdSection);
  return { doc: next, createdSection };
}

export function updateSectionProps(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string,
  patch: Partial<Pick<DrpeSection, "title" | "description" | "visible" | "sourceRef" | "verificationStatus">>
): DrpeProfileDocument {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  const sec = tab?.sections.find((s) => s.id === sectionId);
  if (!sec) return doc;
  Object.assign(sec, patch);
  return next;
}

export function moveSection(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string,
  dir: -1 | 1
): DrpeProfileDocument {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  if (!tab) return doc;
  const sorted = [...tab.sections].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((s) => s.id === sectionId);
  const swapIdx = idx + dir;
  if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return doc;
  const tmp = sorted[idx];
  sorted[idx] = sorted[swapIdx];
  sorted[swapIdx] = tmp;
  tab.sections = sorted.map((s, i) => ({ ...s, order: i + 1 }));
  return next;
}

export function duplicateSection(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string
): { doc: DrpeProfileDocument; duplicatedSection: DrpeSection | null } {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  const source = tab?.sections.find((s) => s.id === sectionId);
  if (!tab || !source) return { doc, duplicatedSection: null };

  const existingSecIds = collectAllSectionIds(next);
  const newSecId = generateUniqueId(`${source.id}-copy`, existingSecIds);
  const maxOrder = tab.sections.reduce((m, s) => Math.max(m, s.order), 0);

  const duplicatedSection: DrpeSection = {
    ...structuredClone(source),
    id: newSecId,
    title: `${source.title} (Copy)`.slice(0, 160),
    order: maxOrder + 1,
    sections: undefined,
  };
  tab.sections.push(duplicatedSection);
  return { doc: next, duplicatedSection };
}

export function deleteSection(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string
): { doc: DrpeProfileDocument; nextSelectedSectionId: string | null } {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  if (!tab) return { doc, nextSelectedSectionId: null };
  tab.sections = tab.sections
    .filter((s) => s.id !== sectionId)
    .sort((a, b) => a.order - b.order)
    .map((s, i) => ({ ...s, order: i + 1 }));
  return { doc: next, nextSelectedSectionId: tab.sections[0]?.id ?? null };
}

// --- Component Operations ---

export function addComponentToSection(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string | null,
  compType: DrpeComponentType
): { doc: DrpeProfileDocument; sectionId: string; componentIndex: number } {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  if (!tab) return { doc, sectionId: "", componentIndex: -1 };

  let targetSec = sectionId ? tab.sections.find((s) => s.id === sectionId) : tab.sections[0];
  if (!targetSec) {
    const existingSecIds = collectAllSectionIds(next);
    const newSecId = generateUniqueId(`${tab.id}-sec-1`, existingSecIds);
    targetSec = {
      id: newSecId,
      title: `${tab.title} Details`,
      order: 1,
      visible: true,
      components: [],
    };
    tab.sections.push(targetSec);
  }

  targetSec.components.push(createDefaultComponent(compType));
  return {
    doc: next,
    sectionId: targetSec.id,
    componentIndex: targetSec.components.length - 1,
  };
}

export function updateComponentAt(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string,
  componentIndex: number,
  updated: DrpeComponent
): DrpeProfileDocument {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  const sec = tab?.sections.find((s) => s.id === sectionId);
  if (!sec || componentIndex < 0 || componentIndex >= sec.components.length) return doc;
  sec.components[componentIndex] = updated;
  return next;
}

export function moveComponent(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string,
  componentIndex: number,
  dir: -1 | 1
): { doc: DrpeProfileDocument; nextIndex: number } {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  const sec = tab?.sections.find((s) => s.id === sectionId);
  const swapIdx = componentIndex + dir;
  if (!sec || componentIndex < 0 || swapIdx < 0 || swapIdx >= sec.components.length) {
    return { doc, nextIndex: componentIndex };
  }
  const tmp = sec.components[componentIndex];
  sec.components[componentIndex] = sec.components[swapIdx];
  sec.components[swapIdx] = tmp;
  return { doc: next, nextIndex: swapIdx };
}

export function duplicateComponent(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string,
  componentIndex: number
): { doc: DrpeProfileDocument; nextIndex: number } {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  const sec = tab?.sections.find((s) => s.id === sectionId);
  if (!sec || componentIndex < 0 || componentIndex >= sec.components.length) {
    return { doc, nextIndex: componentIndex };
  }
  const clone = structuredClone(sec.components[componentIndex]);
  if (clone.id) {
    clone.id = `${clone.id}-copy`;
  }
  sec.components.splice(componentIndex + 1, 0, clone);
  return { doc: next, nextIndex: componentIndex + 1 };
}

export function deleteComponent(
  doc: DrpeProfileDocument,
  tabId: string,
  sectionId: string,
  componentIndex: number
): { doc: DrpeProfileDocument; nextIndex: number | null } {
  const next = structuredClone(doc);
  const tab = next.layout.tabs.find((t) => t.id === tabId);
  const sec = tab?.sections.find((s) => s.id === sectionId);
  if (!sec || componentIndex < 0 || componentIndex >= sec.components.length) {
    return { doc, nextIndex: null };
  }
  sec.components.splice(componentIndex, 1);
  const nextIndex = sec.components.length === 0 ? null : Math.min(componentIndex, sec.components.length - 1);
  return { doc: next, nextIndex };
}

// --- Table Helpers ---

type TableComp = Extract<DrpeComponent, { type: "table" }>;

export function addTableColumn(comp: TableComp, label = "New Column"): TableComp {
  const existingKeys = new Set(comp.columns.map((c) => c.key));
  const key = generateUniqueId("col", existingKeys).replace(/-/g, "_");
  return {
    ...comp,
    columns: [...comp.columns, { key, label, align: "left", format: "text" }],
    rows: comp.rows.map((r) => ({ ...r, [key]: "" })),
  };
}

export function renameTableColumn(comp: TableComp, colIndex: number, label: string): TableComp {
  const columns = comp.columns.map((c, idx) => (idx === colIndex ? { ...c, label } : c));
  return { ...comp, columns };
}

export function deleteTableColumn(comp: TableComp, colIndex: number): TableComp {
  if (comp.columns.length <= 1) return comp;
  const removed = comp.columns[colIndex];
  if (!removed) return comp;
  const columns = comp.columns.filter((_, idx) => idx !== colIndex);
  const rows = comp.rows.map((r) => {
    const nextRow = { ...r };
    delete nextRow[removed.key];
    return nextRow;
  });
  return { ...comp, columns, rows };
}

export function addTableRow(comp: TableComp): TableComp {
  const newRow: Record<string, string | number | boolean | null> = {};
  for (const col of comp.columns) {
    newRow[col.key] = "";
  }
  return { ...comp, rows: [...comp.rows, newRow] };
}

export function updateTableCell(
  comp: TableComp,
  rowIndex: number,
  colKey: string,
  value: string
): TableComp {
  const rows = comp.rows.map((r, idx) => (idx === rowIndex ? { ...r, [colKey]: value } : r));
  return { ...comp, rows };
}

export function deleteTableRow(comp: TableComp, rowIndex: number): TableComp {
  return { ...comp, rows: comp.rows.filter((_, idx) => idx !== rowIndex) };
}

export function moveTableRow(comp: TableComp, rowIndex: number, dir: -1 | 1): TableComp {
  const swapIdx = rowIndex + dir;
  if (rowIndex < 0 || swapIdx < 0 || swapIdx >= comp.rows.length) return comp;
  const rows = [...comp.rows];
  const tmp = rows[rowIndex];
  rows[rowIndex] = rows[swapIdx];
  rows[swapIdx] = tmp;
  return { ...comp, rows };
}
