import {
  ConfirmationOption,
  MonitoringEventType,
  OfficialRecruitmentEvent,
  StudentConfirmationPrompt,
  StudentConfirmationResponse,
  UserApplication,
  UserNotification,
} from "@/types/examprofile";

const TRUSTED_OFFICIAL_DOMAINS = [
  ".gov.in",
  ".nic.in",
  ".ac.in",
  "ibps.in",
  "sbi.co.in",
  "careers.ntpc.co.in",
];

/**
 * Validates that a monitored source URL belongs to an official recruitment authority.
 * Third-party aggregators/blogs are never permitted to trigger verified official events.
 */
export function isOfficialGovernmentUrl(rawUrl: string): {
  valid: boolean;
  reason: string;
} {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { valid: false, reason: "URL must use http or https protocol." };
    }
    const host = parsed.hostname.toLowerCase();
    const isTrusted = TRUSTED_OFFICIAL_DOMAINS.some(
      (domain) => host === domain.replace(/^\./, "") || host.endsWith(domain)
    );
    if (!isTrusted) {
      return {
        valid: false,
        reason: `Domain "${host}" is not a recognized official government/PSU recruitment domain.`,
      };
    }
    return { valid: true, reason: "Verified official domain authority." };
  } catch {
    return { valid: false, reason: "Invalid URL format." };
  }
}

/**
 * Generates a deterministic fingerprint for duplicate official announcement detection.
 */
export function computeEventFingerprint(params: {
  recruitmentId: string;
  eventType: MonitoringEventType;
  title: string;
  officialSourceUrl: string;
}): string {
  const normalized = [
    params.recruitmentId.trim().toLowerCase(),
    params.eventType,
    params.title.trim().toLowerCase().replace(/\s+/g, " "),
    params.officialSourceUrl.trim().toLowerCase().replace(/\/+$/, ""),
  ].join("|");

  // Deterministic FNV-1a 32-bit hash for browser/Node compatibility
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fp_${(hash >>> 0).toString(16).padStart(8, "0")}_${params.eventType.toLowerCase()}`;
}

export const MONITORING_EVENT_LABELS: Record<MonitoringEventType, string> = {
  APPLICATION_OPENED: "Application Opened",
  APPLICATION_CLOSING_SOON: "Application Closing Soon",
  APPLICATION_CLOSED: "Application Closed",
  APPLICATION_STATUS_RELEASED: "Application Status Released",
  EXAM_CITY_RELEASED: "Exam City Released",
  ADMIT_CARD_RELEASED: "Admit Card Released",
  EXAM_DATE_ANNOUNCED: "Exam Date Announced",
  EXAM_RESCHEDULED: "Exam Rescheduled",
  EXAM_COMPLETED: "Exam Completed",
  ANSWER_KEY_RELEASED: "Answer Key Released",
  RESULT_DECLARED: "Result Declared",
  DOCUMENT_VERIFICATION_ANNOUNCED: "Document Verification Announced",
};

/**
 * Generates the contextual student confirmation question and options for an official event.
 * Official announcements only trigger questions; they never establish individual candidate status.
 */
export function buildConfirmationQuestion(
  eventType: MonitoringEventType,
  recruitmentTitle: string
): { question: string; options: ConfirmationOption[] } {
  switch (eventType) {
    case "ADMIT_CARD_RELEASED":
      return {
        question: `Admit card released for ${recruitmentTitle}. Have you downloaded your admit card?`,
        options: [
          {
            label: "Yes, downloaded.",
            value: "Yes, downloaded.",
            suggestedApplicationStatus: "ADMIT_CARD_RELEASED",
          },
          { label: "Not yet.", value: "Not yet." },
          { label: "Not available for me.", value: "Not available for me." },
          {
            label: "I haven't applied.",
            value: "I haven't applied.",
            suggestedApplicationStatus: "NOT_APPLIED",
          },
        ],
      };

    case "EXAM_CITY_RELEASED":
      return {
        question: `Exam city intimation is out for ${recruitmentTitle}. Have you checked your examination city?`,
        options: [
          {
            label: "Yes.",
            value: "Yes.",
            suggestedApplicationStatus: "EXAMINATION_SCHEDULED",
          },
          { label: "Not yet.", value: "Not yet." },
          { label: "Information is unavailable.", value: "Information is unavailable." },
        ],
      };

    case "APPLICATION_CLOSED":
      return {
        question: `Application window closed for ${recruitmentTitle}. Did you submit your application before the deadline?`,
        options: [
          {
            label: "Yes, successfully submitted.",
            value: "Yes, successfully submitted.",
            suggestedApplicationStatus: "APPLIED",
          },
          {
            label: "No.",
            value: "No.",
            suggestedApplicationStatus: "NOT_APPLIED",
          },
          { label: "I am not sure.", value: "I am not sure." },
        ],
      };

    case "APPLICATION_STATUS_RELEASED":
      return {
        question: `Application status portal is live for ${recruitmentTitle}. Have you checked your application status?`,
        options: [
          {
            label: "Accepted.",
            value: "Accepted.",
            suggestedApplicationStatus: "APPLIED",
          },
          {
            label: "Rejected.",
            value: "Rejected.",
            suggestedApplicationStatus: "REJECTED",
          },
          { label: "Under review.", value: "Under review." },
          { label: "Not checked yet.", value: "Not checked yet." },
        ],
      };

    case "RESULT_DECLARED":
      return {
        question: `Result has been declared for ${recruitmentTitle}. Have you checked your result?`,
        options: [
          {
            label: "Qualified.",
            value: "Qualified.",
            suggestedApplicationStatus: "SELECTED",
          },
          {
            label: "Not qualified.",
            value: "Not qualified.",
            suggestedApplicationStatus: "REJECTED",
          },
          { label: "Result not available for me.", value: "Result not available for me." },
          { label: "Not checked yet.", value: "Not checked yet." },
        ],
      };

    case "EXAM_COMPLETED":
      return {
        question: `Examination window concluded for ${recruitmentTitle}. Did you appear for the examination?`,
        options: [
          {
            label: "Yes.",
            value: "Yes.",
            suggestedApplicationStatus: "APPEARED",
          },
          { label: "No.", value: "No." },
          { label: "Exam postponed.", value: "Exam postponed." },
        ],
      };

    case "APPLICATION_OPENED":
      return {
        question: `Applications are now open for ${recruitmentTitle}. Have you started your application?`,
        options: [
          {
            label: "Yes, submitted.",
            value: "Yes, submitted.",
            suggestedApplicationStatus: "APPLIED",
          },
          {
            label: "Interested, will apply soon.",
            value: "Interested, will apply soon.",
            suggestedApplicationStatus: "INTERESTED",
          },
          {
            label: "Not applying.",
            value: "Not applying.",
            suggestedApplicationStatus: "NOT_APPLIED",
          },
        ],
      };

    case "APPLICATION_CLOSING_SOON":
      return {
        question: `Application deadline is approaching for ${recruitmentTitle}. Have you submitted your form?`,
        options: [
          {
            label: "Yes, submitted.",
            value: "Yes, submitted.",
            suggestedApplicationStatus: "APPLIED",
          },
          { label: "Not yet.", value: "Not yet." },
          {
            label: "Not applying.",
            value: "Not applying.",
            suggestedApplicationStatus: "NOT_APPLIED",
          },
        ],
      };

    case "EXAM_DATE_ANNOUNCED":
    case "EXAM_RESCHEDULED":
      return {
        question: `Exam schedule update announced for ${recruitmentTitle}. Have you noted the updated exam date?`,
        options: [
          {
            label: "Yes, noted.",
            value: "Yes, noted.",
            suggestedApplicationStatus: "EXAMINATION_SCHEDULED",
          },
          { label: "Will check later.", value: "Will check later." },
        ],
      };

    case "ANSWER_KEY_RELEASED":
      return {
        question: `Official answer key released for ${recruitmentTitle}. Have you checked your responses?`,
        options: [
          {
            label: "Yes, checked.",
            value: "Yes, checked.",
            suggestedApplicationStatus: "RESULT_AWAITED",
          },
          { label: "Not yet.", value: "Not yet." },
          { label: "Did not appear.", value: "Did not appear." },
        ],
      };

    case "DOCUMENT_VERIFICATION_ANNOUNCED":
      return {
        question: `Document verification schedule released for ${recruitmentTitle}. Are you shortlisted for DV?`,
        options: [
          {
            label: "Yes, shortlisted for DV.",
            value: "Yes, shortlisted for DV.",
            suggestedApplicationStatus: "SELECTED",
          },
          { label: "Not shortlisted.", value: "Not shortlisted." },
          { label: "Not checked yet.", value: "Not checked yet." },
        ],
      };
  }
}

export function isUserTrackingRecruitment(
  recruitmentId: string,
  applications: UserApplication[],
  bookmarks: string[]
): boolean {
  return (
    bookmarks.includes(recruitmentId) ||
    applications.some((a) => a.recruitmentId === recruitmentId)
  );
}

/**
 * Matches an official event to a tracking student, deduplicating notifications & prompts.
 */
export function matchEventToStudent(params: {
  userId: string;
  event: OfficialRecruitmentEvent;
  recruitmentTitle: string;
  recruitmentSlug: string;
  applications: UserApplication[];
  bookmarks: string[];
  existingPrompts: StudentConfirmationPrompt[];
  existingResponses: StudentConfirmationResponse[];
  existingNotifications: UserNotification[];
}): {
  notification: UserNotification | null;
  prompt: StudentConfirmationPrompt | null;
} {
  const {
    userId,
    event,
    recruitmentTitle,
    recruitmentSlug,
    applications,
    bookmarks,
    existingPrompts,
    existingResponses,
    existingNotifications,
  } = params;

  if (!isUserTrackingRecruitment(event.recruitmentId, applications, bookmarks)) {
    return { notification: null, prompt: null };
  }

  const alreadyPromptedOrAnswered =
    existingPrompts.some((p) => p.eventId === event.id && p.userId === userId) ||
    existingResponses.some((r) => r.eventId === event.id && r.userId === userId);

  const alreadyNotified = existingNotifications.some((n) => n.eventId === event.id);

  const notification: UserNotification | null = alreadyNotified
    ? null
    : {
        id: `notif-ev-${event.id}`,
        title: `${MONITORING_EVENT_LABELS[event.eventType]}: ${recruitmentTitle}`,
        message: `${event.title} (Source: ${event.sourceOrganization})`,
        type: "OFFICIAL_EVENT",
        read: false,
        dismissed: false,
        eventId: event.id,
        recruitmentId: event.recruitmentId,
        createdAt: event.detectionTimestamp,
        href: `/jobs/${recruitmentSlug}`,
      };

  if (alreadyPromptedOrAnswered) {
    return { notification, prompt: null };
  }

  const { question, options } = buildConfirmationQuestion(event.eventType, recruitmentTitle);
  const prompt: StudentConfirmationPrompt = {
    id: `prompt-${event.id}-${userId}`,
    userId,
    recruitmentId: event.recruitmentId,
    eventId: event.id,
    eventType: event.eventType,
    question,
    options,
    status: "PENDING",
    createdAt: event.detectionTimestamp,
  };

  return { notification, prompt };
}

/**
 * Applies a student's explicit confirmation, creating an audit record and updating
 * the personal application tracker ONLY after confirmation.
 */
export function applyStudentConfirmation(params: {
  prompt: StudentConfirmationPrompt;
  selectedOption: ConfirmationOption;
  applications: UserApplication[];
  nowIso?: string;
}): {
  auditResponse: StudentConfirmationResponse;
  updatedApplications: UserApplication[];
} {
  const timestamp = params.nowIso ?? new Date().toISOString();
  const auditResponse: StudentConfirmationResponse = {
    id: `resp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: params.prompt.userId,
    recruitmentId: params.prompt.recruitmentId,
    eventId: params.prompt.eventId,
    response: params.selectedOption.value,
    mappedApplicationStatus: params.selectedOption.suggestedApplicationStatus,
    responseTimestamp: timestamp,
  };

  const existingApp = params.applications.find(
    (a) => a.recruitmentId === params.prompt.recruitmentId
  );

  let updatedApplications: UserApplication[];
  if (existingApp) {
    updatedApplications = params.applications.map((app) =>
      app.id === existingApp.id
        ? {
            ...app,
            status: params.selectedOption.suggestedApplicationStatus ?? app.status,
            officialEventStatus: params.prompt.eventType,
            lastConfirmationAt: timestamp,
            pendingConfirmationEventId: null,
            updatedAt: timestamp,
          }
        : app
    );
  } else {
    updatedApplications = [
      {
        id: `app-${Date.now()}`,
        recruitmentId: params.prompt.recruitmentId,
        status: params.selectedOption.suggestedApplicationStatus ?? "INTERESTED",
        officialEventStatus: params.prompt.eventType,
        lastConfirmationAt: timestamp,
        pendingConfirmationEventId: null,
        applicationNumber: "",
        registrationNumber: "",
        applicationDate: "",
        feePaid: 0,
        notes: `Confirmed via official event prompt: "${params.selectedOption.label}"`,
        attachedDocIds: [],
        updatedAt: timestamp,
      },
      ...params.applications,
    ];
  }

  return { auditResponse, updatedApplications };
}
