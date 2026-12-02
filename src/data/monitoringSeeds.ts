import {
  MonitoredOfficialSource,
  OfficialRecruitmentEvent,
  SourceCheckLog,
  StudentConfirmationPrompt,
  StudentConfirmationResponse,
} from "@/types/examprofile";
import { buildConfirmationQuestion, computeEventFingerprint } from "@/lib/monitoringEngine";

export const DEFAULT_MONITORED_SOURCES: MonitoredOfficialSource[] = [
  {
    id: "msrc-ssc-cgl",
    organizationId: "org-ssc",
    recruitmentId: "rec-ssc-cgl-2026",
    label: "SSC Official Portal — Notice Board",
    url: "https://ssc.gov.in",
    sourceKind: "OFFICIAL_WEBSITE",
    frequency: "1h",
    enabled: true,
    lastCheckedAt: "2026-12-01T18:00:00Z",
    lastCheckStatus: "OK",
    lastHttpStatus: 200,
    lastError: null,
  },
  {
    id: "msrc-bpsc-71",
    organizationId: "org-bpsc",
    recruitmentId: "rec-bpsc-71-cce",
    label: "BPSC Official Announcements",
    url: "https://bpsc.bih.nic.in",
    sourceKind: "OFFICIAL_NOTIFICATION",
    frequency: "1h",
    enabled: true,
    lastCheckedAt: "2026-12-01T18:00:00Z",
    lastCheckStatus: "OK",
    lastHttpStatus: 200,
    lastError: null,
  },
  {
    id: "msrc-rrb-ntpc",
    organizationId: "org-rrb",
    recruitmentId: "rec-rrb-ntpc-2026",
    label: "RRB Chandigarh Official CEN Portal",
    url: "https://www.rrbcdg.gov.in",
    sourceKind: "OFFICIAL_WEBSITE",
    frequency: "6h",
    enabled: true,
    lastCheckedAt: "2026-12-01T17:30:00Z",
    lastCheckStatus: "OK",
    lastHttpStatus: 200,
    lastError: null,
  },
  {
    id: "msrc-upsc-cse",
    organizationId: "org-upsc",
    recruitmentId: "rec-upsc-cse-2026",
    label: "UPSC Active Examinations Feed",
    url: "https://upsc.gov.in",
    sourceKind: "OFFICIAL_WEBSITE",
    frequency: "6h",
    enabled: true,
    lastCheckedAt: "2026-12-01T16:00:00Z",
    lastCheckStatus: "FAILED",
    lastHttpStatus: 503,
    lastError: "Upstream official portal returned HTTP 503 (simulated timeout/maintenance).",
  },
];

export const DEFAULT_OFFICIAL_EVENTS: OfficialRecruitmentEvent[] = [
  {
    id: "ev-rrb-ntpc-city",
    recruitmentId: "rec-rrb-ntpc-2026",
    organizationId: "org-rrb",
    sourceId: "msrc-rrb-ntpc",
    officialSourceUrl: "https://www.rrbcdg.gov.in",
    sourceOrganization: "Railway Recruitment Board (RRB)",
    detectionTimestamp: "2026-12-01T18:05:00Z",
    publicationTimestamp: "2026-12-01T17:45:00Z",
    eventType: "EXAM_CITY_RELEASED",
    title: "CEN 05/2026 Exam City & Date Intimation Link Activated (Demo)",
    summary: "Official public link published on RRB portal for CBT-1 city intimation.",
    verificationStatus: "VERIFIED",
    eventFingerprint: computeEventFingerprint({
      recruitmentId: "rec-rrb-ntpc-2026",
      eventType: "EXAM_CITY_RELEASED",
      title: "CEN 05/2026 Exam City & Date Intimation Link Activated (Demo)",
      officialSourceUrl: "https://www.rrbcdg.gov.in",
    }),
  },
  {
    id: "ev-ssc-cgl-closing",
    recruitmentId: "rec-ssc-cgl-2026",
    organizationId: "org-ssc",
    sourceId: "msrc-ssc-cgl",
    officialSourceUrl: "https://ssc.gov.in",
    sourceOrganization: "Staff Selection Commission (SSC)",
    detectionTimestamp: "2026-12-01T12:00:00Z",
    publicationTimestamp: "2026-12-01T11:30:00Z",
    eventType: "APPLICATION_CLOSING_SOON",
    title: "Important Notice: SSC CGL 2026 Application Window Closing Reminder (Demo)",
    summary: "Candidates advised to submit before final deadline to avoid server congestion.",
    verificationStatus: "VERIFIED",
    eventFingerprint: computeEventFingerprint({
      recruitmentId: "rec-ssc-cgl-2026",
      eventType: "APPLICATION_CLOSING_SOON",
      title: "Important Notice: SSC CGL 2026 Application Window Closing Reminder (Demo)",
      officialSourceUrl: "https://ssc.gov.in",
    }),
  },
];

export const DEFAULT_CHECK_LOGS: SourceCheckLog[] = [
  {
    id: "log-1",
    sourceId: "msrc-rrb-ntpc",
    sourceUrl: "https://www.rrbcdg.gov.in",
    checkedAt: "2026-12-01T18:05:00Z",
    status: "OK",
    httpStatus: 200,
    detectedEventsCount: 1,
  },
  {
    id: "log-2",
    sourceId: "msrc-upsc-cse",
    sourceUrl: "https://upsc.gov.in",
    checkedAt: "2026-12-01T16:00:00Z",
    status: "FAILED",
    httpStatus: 503,
    detectedEventsCount: 0,
    errorMessage: "Upstream official portal returned HTTP 503 (maintenance).",
  },
];

const rrbCityQ = buildConfirmationQuestion(
  "EXAM_CITY_RELEASED",
  "RRB NTPC Graduate Level 2026 (CEN 05/2026)"
);

export const DEFAULT_CONFIRMATION_PROMPTS: StudentConfirmationPrompt[] = [
  {
    id: "prompt-ev-rrb-ntpc-city-user-demo-1",
    userId: "user-demo-1",
    recruitmentId: "rec-rrb-ntpc-2026",
    eventId: "ev-rrb-ntpc-city",
    eventType: "EXAM_CITY_RELEASED",
    question: rrbCityQ.question,
    options: rrbCityQ.options,
    status: "PENDING",
    createdAt: "2026-12-01T18:05:00Z",
  },
];

export const DEFAULT_CONFIRMATION_RESPONSES: StudentConfirmationResponse[] = [];
