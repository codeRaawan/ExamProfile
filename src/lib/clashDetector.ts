import { Recruitment, UserApplication } from "@/types/examprofile";

export interface ExamClashAlert {
  id: string;
  date: string;
  recruitments: Array<{ id: string; title: string; slug: string; label: string }>;
  severity: "EXACT_CONFLICT" | "RESCHEDULE_CONFLICT";
  message: string;
}

/**
 * Detects exact exam-date conflicts across a student's applied recruitments.
 * Never claims a conflict when only a broad tentative window is known.
 */
export function detectExamClashes(
  applications: UserApplication[],
  recruitments: Recruitment[]
): ExamClashAlert[] {
  const appliedIds = new Set(
    applications
      .filter((a) => a.status !== "INTERESTED" && a.status !== "NOT_APPLIED")
      .map((a) => a.recruitmentId)
  );

  const exactExamDatesByDay = new Map<
    string,
    Array<{ id: string; title: string; slug: string; label: string }>
  >();

  recruitments
    .filter((r) => appliedIds.has(r.id))
    .forEach((rec) => {
      rec.dates
        .filter((d) => d.eventType === "EXAM" && !d.isTentative)
        .forEach((d) => {
          const list = exactExamDatesByDay.get(d.date) ?? [];
          list.push({
            id: rec.id,
            title: rec.title,
            slug: rec.slug,
            label: d.label,
          });
          exactExamDatesByDay.set(d.date, list);
        });
    });

  const alerts: ExamClashAlert[] = [];
  exactExamDatesByDay.forEach((items, date) => {
    if (items.length >= 2) {
      alerts.push({
        id: `clash-${date}`,
        date,
        recruitments: items,
        severity: "EXACT_CONFLICT",
        message: `${items.length} applied examinations fall on ${date}: ${items
          .map((i) => i.title)
          .join(" & ")}.`,
      });
    }
  });

  return alerts.sort((a, b) => a.date.localeCompare(b.date));
}
