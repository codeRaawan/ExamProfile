import {
  DrpeProfileDocument,
  DrpeSection,
  DrpeTab,
  drpeSectionSchema,
  drpeTabSchema,
} from "../schemas/drpeSchema";
import { validateDrpeDocument } from "../schemas/drpeValidator";

export type DrpeImportMode =
  | "CREATE"
  | "UPDATE"
  | "PARTIAL_UPDATE"
  | "REPLACE_SELECTED_SECTION"
  | "ADD_TAB"
  | "UPDATE_TAB"
  | "DELETE_TAB"
  | "CLONE_AND_IMPORT";

export interface DrpeDiffReport {
  addedTabs: string[];
  updatedTabs: string[];
  removedTabs: string[];
  totalTabsAfter: number;
  totalSectionsAfter: number;
}

export interface DrpeImportApplyResult {
  ok: boolean;
  mergedDocument?: DrpeProfileDocument;
  diff?: DrpeDiffReport;
  errors: Array<{ path: string; message: string }>;
}

function upsertSectionInTree(
  sections: DrpeSection[],
  targetSection: DrpeSection
): { sections: DrpeSection[]; updated: boolean } {
  let found = false;
  const next = sections.map((sec) => {
    if (sec.id === targetSection.id) {
      found = true;
      return targetSection;
    }
    if (sec.sections && sec.sections.length > 0) {
      const nested = upsertSectionInTree(sec.sections, targetSection);
      if (nested.updated) {
        found = true;
        return { ...sec, sections: nested.sections };
      }
    }
    return sec;
  });

  if (!found) {
    return { sections: [...next, targetSection], updated: false };
  }
  return { sections: next, updated: true };
}

function countSections(sections: DrpeSection[]): number {
  return sections.reduce(
    (sum, sec) => sum + 1 + (sec.sections ? countSections(sec.sections) : 0),
    0
  );
}

export function applyDrpeImport(params: {
  mode: DrpeImportMode;
  existingDoc: DrpeProfileDocument | null;
  payload: unknown;
  targetTabId?: string;
  targetSectionId?: string;
  confirmDestructive?: boolean;
}): DrpeImportApplyResult {
  const { mode, existingDoc, payload, targetTabId, confirmDestructive } = params;

  if (mode === "CREATE" || mode === "UPDATE" || mode === "CLONE_AND_IMPORT") {
    const validation = validateDrpeDocument(payload);
    if (!validation.valid || !validation.parsed) {
      return {
        ok: false,
        errors: validation.errors.map((e) => ({ path: e.path, message: e.message })),
      };
    }

    const nextDoc = validation.parsed;
    const prevTabIds = new Set(existingDoc?.layout.tabs.map((t) => t.id) ?? []);
    const nextTabIds = new Set(nextDoc.layout.tabs.map((t) => t.id));

    return {
      ok: true,
      mergedDocument: nextDoc,
      diff: {
        addedTabs: [...nextTabIds].filter((id) => !prevTabIds.has(id)),
        updatedTabs: [...nextTabIds].filter((id) => prevTabIds.has(id)),
        removedTabs: [...prevTabIds].filter((id) => !nextTabIds.has(id)),
        totalTabsAfter: nextDoc.layout.tabs.length,
        totalSectionsAfter: nextDoc.layout.tabs.reduce(
          (s, t) => s + countSections(t.sections),
          0
        ),
      },
      errors: [],
    };
  }

  if (!existingDoc) {
    return {
      ok: false,
      errors: [{ path: "$", message: `Cannot run ${mode} without an existing profile configuration.` }],
    };
  }

  const base = structuredClone(existingDoc);

  if (mode === "ADD_TAB") {
    const parsedTab = drpeTabSchema.safeParse(payload);
    if (!parsedTab.success) {
      return {
        ok: false,
        errors: parsedTab.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      };
    }
    if (base.layout.tabs.some((t) => t.id === parsedTab.data.id)) {
      return {
        ok: false,
        errors: [{ path: "id", message: `Tab "${parsedTab.data.id}" already exists.` }],
      };
    }
    base.layout.tabs.push(parsedTab.data);
    const check = validateDrpeDocument(base);
    if (!check.valid || !check.parsed) {
      return { ok: false, errors: check.errors };
    }
    return {
      ok: true,
      mergedDocument: check.parsed,
      diff: {
        addedTabs: [parsedTab.data.id],
        updatedTabs: [],
        removedTabs: [],
        totalTabsAfter: check.parsed.layout.tabs.length,
        totalSectionsAfter: check.stats.totalSections,
      },
      errors: [],
    };
  }

  if (mode === "UPDATE_TAB") {
    const parsedTab = drpeTabSchema.safeParse(payload);
    if (!parsedTab.success) {
      return {
        ok: false,
        errors: parsedTab.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      };
    }
    const idx = base.layout.tabs.findIndex((t) => t.id === (targetTabId ?? parsedTab.data.id));
    if (idx === -1) {
      return {
        ok: false,
        errors: [{ path: "id", message: `Target tab "${targetTabId ?? parsedTab.data.id}" not found.` }],
      };
    }
    base.layout.tabs[idx] = parsedTab.data;
    const check = validateDrpeDocument(base);
    if (!check.valid || !check.parsed) {
      return { ok: false, errors: check.errors };
    }
    return {
      ok: true,
      mergedDocument: check.parsed,
      diff: {
        addedTabs: [],
        updatedTabs: [parsedTab.data.id],
        removedTabs: [],
        totalTabsAfter: check.parsed.layout.tabs.length,
        totalSectionsAfter: check.stats.totalSections,
      },
      errors: [],
    };
  }

  if (mode === "DELETE_TAB") {
    if (!targetTabId) {
      return { ok: false, errors: [{ path: "targetTabId", message: "targetTabId is required." }] };
    }
    if (!confirmDestructive) {
      return {
        ok: false,
        errors: [{ path: "confirmDestructive", message: "Explicit confirmation is required to delete a tab." }],
      };
    }
    if (!base.layout.tabs.some((t) => t.id === targetTabId)) {
      return { ok: false, errors: [{ path: "targetTabId", message: `Tab "${targetTabId}" not found.` }] };
    }
    base.layout.tabs = base.layout.tabs.filter((t) => t.id !== targetTabId);
    const check = validateDrpeDocument(base);
    if (!check.valid || !check.parsed) {
      return { ok: false, errors: check.errors };
    }
    return {
      ok: true,
      mergedDocument: check.parsed,
      diff: {
        addedTabs: [],
        updatedTabs: [],
        removedTabs: [targetTabId],
        totalTabsAfter: check.parsed.layout.tabs.length,
        totalSectionsAfter: check.stats.totalSections,
      },
      errors: [],
    };
  }

  if (mode === "REPLACE_SELECTED_SECTION") {
    const parsedSec = drpeSectionSchema.safeParse(payload);
    if (!parsedSec.success) {
      return {
        ok: false,
        errors: parsedSec.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      };
    }
    if (!targetTabId) {
      return {
        ok: false,
        errors: [{ path: "targetTabId", message: "targetTabId is required for REPLACE_SELECTED_SECTION." }],
      };
    }
    const tabIdx = base.layout.tabs.findIndex((t) => t.id === targetTabId);
    if (tabIdx === -1) {
      return { ok: false, errors: [{ path: "targetTabId", message: `Tab "${targetTabId}" not found.` }] };
    }
    const res = upsertSectionInTree(base.layout.tabs[tabIdx].sections, parsedSec.data);
    base.layout.tabs[tabIdx] = { ...base.layout.tabs[tabIdx], sections: res.sections };
    const check = validateDrpeDocument(base);
    if (!check.valid || !check.parsed) {
      return { ok: false, errors: check.errors };
    }
    return {
      ok: true,
      mergedDocument: check.parsed,
      diff: {
        addedTabs: [],
        updatedTabs: [targetTabId],
        removedTabs: [],
        totalTabsAfter: check.parsed.layout.tabs.length,
        totalSectionsAfter: check.stats.totalSections,
      },
      errors: [],
    };
  }

  // PARTIAL_UPDATE: merge supplied tabs by stable ID, preserving existing tabs/fields
  const partial = payload as Partial<DrpeProfileDocument>;
  const addedTabs: string[] = [];
  const updatedTabs: string[] = [];

  if (partial.profile) {
    base.profile = {
      ...base.profile,
      ...partial.profile,
      recruitmentId: base.profile.recruitmentId,
    };
  }
  if (partial.data && typeof partial.data === "object") {
    base.data = { ...base.data, ...partial.data };
  }
  if (Array.isArray(partial.sources)) {
    const byId = new Map(base.sources.map((s) => [s.id, s]));
    for (const s of partial.sources) {
      byId.set(s.id, s);
    }
    base.sources = [...byId.values()];
  }
  if (partial.layout?.tabs && Array.isArray(partial.layout.tabs)) {
    const tabMap = new Map<string, DrpeTab>(base.layout.tabs.map((t) => [t.id, t]));
    for (const incoming of partial.layout.tabs) {
      if (tabMap.has(incoming.id)) {
        updatedTabs.push(incoming.id);
      } else {
        addedTabs.push(incoming.id);
      }
      tabMap.set(incoming.id, incoming);
    }
    base.layout.tabs = [...tabMap.values()];
  }

  const check = validateDrpeDocument(base);
  if (!check.valid || !check.parsed) {
    return { ok: false, errors: check.errors };
  }
  return {
    ok: true,
    mergedDocument: check.parsed,
    diff: {
      addedTabs,
      updatedTabs,
      removedTabs: [],
      totalTabsAfter: check.parsed.layout.tabs.length,
      totalSectionsAfter: check.stats.totalSections,
    },
    errors: [],
  };
}
