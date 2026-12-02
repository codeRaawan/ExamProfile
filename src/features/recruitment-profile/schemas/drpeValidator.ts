import {
  DrpeProfileDocument,
  DrpeSection,
  drpeProfileDocumentSchema,
} from "./drpeSchema";

export interface DrpeValidationIssue {
  path: string;
  message: string;
  severity: "error" | "warning";
}

export interface DrpeValidationLimits {
  maxPayloadBytes?: number;
  maxNestingDepth?: number;
  maxTabs?: number;
  maxSectionsPerTab?: number;
  maxComponentsPerSection?: number;
  maxTableRows?: number;
}

export interface DrpeValidationReport {
  valid: boolean;
  parsed: DrpeProfileDocument | null;
  errors: DrpeValidationIssue[];
  warnings: DrpeValidationIssue[];
  stats: {
    totalTabs: number;
    totalSections: number;
    totalComponents: number;
    maxDepthObserved: number;
    duplicateIds: string[];
    unresolvedSources: string[];
  };
}

const DEFAULT_LIMITS: Required<DrpeValidationLimits> = {
  maxPayloadBytes: 512 * 1024, // 512 KB
  maxNestingDepth: 4,
  maxTabs: 25,
  maxSectionsPerTab: 30,
  maxComponentsPerSection: 25,
  maxTableRows: 500,
};

export function validateDrpeDocument(
  input: string | unknown,
  limits?: DrpeValidationLimits
): DrpeValidationReport {
  const cfg = { ...DEFAULT_LIMITS, ...limits };
  const errors: DrpeValidationIssue[] = [];
  const warnings: DrpeValidationIssue[] = [];

  let rawObj: unknown = input;
  if (typeof input === "string") {
    const byteSize = new TextEncoder().encode(input).length;
    if (byteSize > cfg.maxPayloadBytes) {
      return {
        valid: false,
        parsed: null,
        errors: [
          {
            path: "$",
            message: `Payload size (${byteSize} bytes) exceeds maximum limit (${cfg.maxPayloadBytes} bytes).`,
            severity: "error",
          },
        ],
        warnings: [],
        stats: {
          totalTabs: 0,
          totalSections: 0,
          totalComponents: 0,
          maxDepthObserved: 0,
          duplicateIds: [],
          unresolvedSources: [],
        },
      };
    }
    try {
      rawObj = JSON.parse(input);
    } catch (err) {
      return {
        valid: false,
        parsed: null,
        errors: [
          {
            path: "$",
            message: `Invalid JSON syntax: ${err instanceof Error ? err.message : "Parse error"}`,
            severity: "error",
          },
        ],
        warnings: [],
        stats: {
          totalTabs: 0,
          totalSections: 0,
          totalComponents: 0,
          maxDepthObserved: 0,
          duplicateIds: [],
          unresolvedSources: [],
        },
      };
    }
  } else {
    const serializedBytes = new TextEncoder().encode(JSON.stringify(rawObj ?? {})).length;
    if (serializedBytes > cfg.maxPayloadBytes) {
      errors.push({
        path: "$",
        message: `Payload size (${serializedBytes} bytes) exceeds maximum limit (${cfg.maxPayloadBytes} bytes).`,
        severity: "error",
      });
    }
  }

  const zodResult = drpeProfileDocumentSchema.safeParse(rawObj);
  if (!zodResult.success) {
    for (const issue of zodResult.error.issues) {
      errors.push({
        path: issue.path.length > 0 ? issue.path.join(".") : "$",
        message: issue.message,
        severity: "error",
      });
    }
    return {
      valid: false,
      parsed: null,
      errors,
      warnings,
      stats: {
        totalTabs: 0,
        totalSections: 0,
        totalComponents: 0,
        maxDepthObserved: 0,
        duplicateIds: [],
        unresolvedSources: [],
      },
    };
  }

  const doc = zodResult.data;
  const tabIds = new Set<string>();
  const tabSlugs = new Set<string>();
  const sectionIds = new Set<string>();
  const duplicateIds: string[] = [];
  const unresolvedSources: string[] = [];
  const knownSourceIds = new Set(doc.sources.map((s) => s.id));

  if (doc.layout.tabs.length > cfg.maxTabs) {
    errors.push({
      path: "layout.tabs",
      message: `Tab count (${doc.layout.tabs.length}) exceeds maximum (${cfg.maxTabs}).`,
      severity: "error",
    });
  }

  let totalSections = 0;
  let totalComponents = 0;
  let maxDepthObserved = 0;

  function inspectSections(sections: DrpeSection[], basePath: string, depth: number) {
    if (depth > maxDepthObserved) maxDepthObserved = depth;
    if (depth > cfg.maxNestingDepth) {
      errors.push({
        path: basePath,
        message: `Section nesting depth (${depth}) exceeds configured maximum (${cfg.maxNestingDepth}).`,
        severity: "error",
      });
      return;
    }

    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const sec = sections[sIdx];
      const secPath = `${basePath}[${sIdx}]`;
      totalSections += 1;

      if (sectionIds.has(sec.id)) {
        duplicateIds.push(sec.id);
        errors.push({
          path: `${secPath}.id`,
          message: `Duplicate section ID "${sec.id}".`,
          severity: "error",
        });
      } else {
        sectionIds.add(sec.id);
      }

      if (sec.sourceRef && !knownSourceIds.has(sec.sourceRef)) {
        unresolvedSources.push(sec.sourceRef);
        warnings.push({
          path: `${secPath}.sourceRef`,
          message: `Source reference "${sec.sourceRef}" is not listed in top-level sources.`,
          severity: "warning",
        });
      }

      if (sec.components.length > cfg.maxComponentsPerSection) {
        errors.push({
          path: `${secPath}.components`,
          message: `Component count (${sec.components.length}) exceeds maximum (${cfg.maxComponentsPerSection}).`,
          severity: "error",
        });
      }

      for (let cIdx = 0; cIdx < sec.components.length; cIdx++) {
        const comp = sec.components[cIdx];
        totalComponents += 1;
        if (comp.type === "table" && comp.rows.length > cfg.maxTableRows) {
          errors.push({
            path: `${secPath}.components[${cIdx}].rows`,
            message: `Table row count (${comp.rows.length}) exceeds maximum (${cfg.maxTableRows}).`,
            severity: "error",
          });
        }
      }

      if (sec.sections && sec.sections.length > 0) {
        inspectSections(sec.sections, `${secPath}.sections`, depth + 1);
      }
    }
  }

  for (let tIdx = 0; tIdx < doc.layout.tabs.length; tIdx++) {
    const tab = doc.layout.tabs[tIdx];
    const tabPath = `layout.tabs[${tIdx}]`;

    if (tabIds.has(tab.id)) {
      duplicateIds.push(tab.id);
      errors.push({
        path: `${tabPath}.id`,
        message: `Duplicate tab ID "${tab.id}".`,
        severity: "error",
      });
    } else {
      tabIds.add(tab.id);
    }

    if (tabSlugs.has(tab.slug)) {
      errors.push({
        path: `${tabPath}.slug`,
        message: `Duplicate tab slug "${tab.slug}".`,
        severity: "error",
      });
    } else {
      tabSlugs.add(tab.slug);
    }

    if (tab.sections.length > cfg.maxSectionsPerTab) {
      errors.push({
        path: `${tabPath}.sections`,
        message: `Tab section count (${tab.sections.length}) exceeds maximum (${cfg.maxSectionsPerTab}).`,
        severity: "error",
      });
    }

    inspectSections(tab.sections, `${tabPath}.sections`, 1);
  }

  return {
    valid: errors.length === 0,
    parsed: errors.length === 0 ? doc : null,
    errors,
    warnings,
    stats: {
      totalTabs: doc.layout.tabs.length,
      totalSections,
      totalComponents,
      maxDepthObserved,
      duplicateIds,
      unresolvedSources,
    },
  };
}
