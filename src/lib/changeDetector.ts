export type ChangeCategory =
  | "VACANCY_REVISION"
  | "AGE_CRITERIA"
  | "DEADLINE_EXTENSION"
  | "EXAM_DATE_CHANGE"
  | "ELIGIBILITY_CHANGE"
  | "SELECTION_PROCEDURE"
  | "GENERAL_TEXT";

export interface NotificationDiffLine {
  type: "ADDED" | "REMOVED" | "UNCHANGED";
  text: string;
  category?: ChangeCategory;
}

export interface NotificationChangeReport {
  hasChanges: boolean;
  requiresManualReview: boolean;
  reviewReason?: string;
  detectedCategories: ChangeCategory[];
  diffLines: NotificationDiffLine[];
}

export function normalizeNotificationText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function classifyChangedLine(line: string): ChangeCategory {
  const lower = line.toLowerCase();
  if (/vacanc|post|seat/.test(lower)) return "VACANCY_REVISION";
  if (/age|relaxation|born between/.test(lower)) return "AGE_CRITERIA";
  if (/last date|closing|deadline|extend/.test(lower)) return "DEADLINE_EXTENSION";
  if (/exam date|schedule|postpone|reschedule/.test(lower)) return "EXAM_DATE_CHANGE";
  if (/qualification|degree|eligib/.test(lower)) return "ELIGIBILITY_CHANGE";
  if (/tier|stage|pattern|negative mark|interview/.test(lower)) return "SELECTION_PROCEDURE";
  return "GENERAL_TEXT";
}

/**
 * Deterministic, non-AI notification text diff & section classifier.
 * If text is empty/binary/unparseable (e.g. scanned PDF), routes to manual admin review.
 */
export function detectNotificationChanges(
  previousRaw: string,
  latestRaw: string,
  isScannedOrUnparseable = false
): NotificationChangeReport {
  if (isScannedOrUnparseable || latestRaw.trim().length < 10) {
    return {
      hasChanges: false,
      requiresManualReview: true,
      reviewReason:
        "Source appears to be a scanned PDF or unparseable document. Routed to manual admin review.",
      detectedCategories: [],
      diffLines: [],
    };
  }

  const prevLines = normalizeNotificationText(previousRaw).split("\n").filter(Boolean);
  const nextLines = normalizeNotificationText(latestRaw).split("\n").filter(Boolean);

  const prevSet = new Set(prevLines);
  const nextSet = new Set(nextLines);
  const diffLines: NotificationDiffLine[] = [];
  const categories = new Set<ChangeCategory>();

  prevLines.forEach((line) => {
    if (!nextSet.has(line)) {
      const cat = classifyChangedLine(line);
      categories.add(cat);
      diffLines.push({ type: "REMOVED", text: line, category: cat });
    }
  });

  nextLines.forEach((line) => {
    if (!prevSet.has(line)) {
      const cat = classifyChangedLine(line);
      categories.add(cat);
      diffLines.push({ type: "ADDED", text: line, category: cat });
    } else {
      diffLines.push({ type: "UNCHANGED", text: line });
    }
  });

  const hasChanges = diffLines.some((d) => d.type !== "UNCHANGED");

  return {
    hasChanges,
    requiresManualReview: false,
    detectedCategories: Array.from(categories),
    diffLines,
  };
}
