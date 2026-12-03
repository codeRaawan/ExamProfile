"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ORGANIZATIONS } from "@/data/organizations";
import { EXAMINATIONS } from "@/data/examinations";
import { RECRUITMENTS } from "@/data/recruitments";
import { RECRUITMENT_POSTS } from "@/data/posts";
import {
  CmsImportHistoryRecord,
  CmsImportMode,
  CmsSectionKey,
  executeCmsImport,
} from "@/lib/cms/importer";
import { CmsRecruitmentDocument, PublishingWorkflowState } from "@/lib/cms/schema";
import {
  DEFAULT_APPLICATIONS,
  DEFAULT_BOOKMARKS,
  DEFAULT_DOCUMENTS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_SETTINGS,
  DEFAULT_USER_PROFILE,
} from "@/data/defaultUser";
import {
  DEFAULT_CHECK_LOGS,
  DEFAULT_CONFIRMATION_PROMPTS,
  DEFAULT_CONFIRMATION_RESPONSES,
  DEFAULT_MONITORED_SOURCES,
  DEFAULT_OFFICIAL_EVENTS,
} from "@/data/monitoringSeeds";
import {
  AppSettings,
  AuditLogEntry,
  ConfirmationOption,
  Examination,
  MonitoredOfficialSource,
  MonitoringEventType,
  OfficialRecruitmentEvent,
  Organization,
  Recruitment,
  RecruitmentPost,
  SourceCheckLog,
  StudentConfirmationPrompt,
  StudentConfirmationResponse,
  TrackingTimelineEntry,
  UserApplication,
  UserDocumentMetadata,
  UserNotification,
  UserPostPreference,
  UserProfile,
  UserReminder,
  UserWatchlistItem,
  VerificationStatus,
} from "@/types/examprofile";
import { clearUserStorage, readFromStorage, STORAGE_KEYS, writeToStorage } from "@/lib/storage";
import { mapApiProfileToUserProfile } from "@/lib/profileMapper";
import {
  applyStudentConfirmation,
  computeEventFingerprint,
  matchEventToStudent,
} from "@/lib/monitoringEngine";

interface AdminCatalogState {
  organizations: Organization[];
  examinations: Examination[];
  recruitments: Recruitment[];
}

interface ExamProfileContextValue {
  hydrated: boolean;
  // Catalog (Demo + Admin overrides)
  organizations: Organization[];
  examinations: Examination[];
  recruitments: Recruitment[];
  // User state (localStorage)
  profile: UserProfile;
  applications: UserApplication[];
  documents: UserDocumentMetadata[];
  notifications: UserNotification[];
  bookmarks: string[];
  settings: AppSettings;
  // Method A Monitoring & Student Confirmation State
  monitoredSources: MonitoredOfficialSource[];
  officialEvents: OfficialRecruitmentEvent[];
  sourceCheckLogs: SourceCheckLog[];
  confirmationPrompts: StudentConfirmationPrompt[];
  confirmationResponses: StudentConfirmationResponse[];
  // Watchlist, Reminders, Preferences, Timeline
  watchlist: UserWatchlistItem[];
  reminders: UserReminder[];
  postPreferences: UserPostPreference[];
  timelineEntries: TrackingTimelineEntry[];
  // Recruitment Studio CMS State
  cmsPosts: RecruitmentPost[];
  cmsImportHistory: CmsImportHistoryRecord[];
  cmsWorkflowStates: Record<string, PublishingWorkflowState>;
  auditLogs: AuditLogEntry[];
  recordAuditLog: (entry: Omit<AuditLogEntry, "id" | "timestamp">) => void;
  updateOrganization: (org: Organization) => void;
  updateExamination: (exam: Examination) => void;
  runCmsImport: (params: {
    doc: CmsRecruitmentDocument;
    mode: CmsImportMode;
    selectedSections: CmsSectionKey[];
    fileName: string;
  }) => CmsImportHistoryRecord;
  rollbackCmsImport: (
    importId: string,
    forceReconcile?: boolean
  ) => { success: boolean; conflict: boolean; message: string };
  setCycleWorkflowState: (cycleId: string, state: PublishingWorkflowState) => void;
  // Actions
  updateProfile: (next: UserProfile) => void;
  toggleBookmark: (recruitmentId: string) => void;
  markAsApplied: (input: {
    recruitmentId: string;
    applicationNumber?: string;
    registrationNumber?: string;
    applicationDate?: string;
    feePaid?: number;
    notes?: string;
  }) => { created: boolean; duplicate: boolean; application: UserApplication };
  addToWatchlist: (recruitmentId: string) => void;
  removeFromWatchlist: (recruitmentId: string) => void;
  addReminder: (input: {
    recruitmentId: string;
    title: string;
    reminderDate: string;
    note?: string;
  }) => void;
  deleteReminder: (id: string) => void;
  savePostPreferenceDraft: (recruitmentId: string, rankedPostIds: string[]) => void;
  submitPostPreferences: (recruitmentId: string, rankedPostIds: string[]) => void;
  upsertApplication: (app: UserApplication) => void;
  deleteApplication: (applicationId: string) => void;
  addDocument: (doc: UserDocumentMetadata) => void;
  deleteDocument: (docId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  updateSettings: (next: Partial<AppSettings>) => void;
  // Student Confirmation Actions
  answerConfirmationPrompt: (promptId: string, option: ConfirmationOption) => void;
  dismissConfirmationPrompt: (promptId: string) => void;
  // Admin & Monitoring Actions
  addMonitoredSource: (source: MonitoredOfficialSource) => void;
  updateMonitoredSource: (source: MonitoredOfficialSource) => void;
  runSourceCheck: (sourceId: string) => Promise<SourceCheckLog>;
  publishOfficialEvent: (input: {
    recruitmentId: string;
    organizationId: string;
    sourceId: string;
    officialSourceUrl: string;
    sourceOrganization: string;
    publicationTimestamp: string | null;
    eventType: MonitoringEventType;
    title: string;
    summary: string;
    verificationStatus: VerificationStatus;
  }) => { created: boolean; duplicate: boolean };
  verifyOfficialEvent: (
    eventId: string,
    verificationStatus: VerificationStatus,
    eventType?: MonitoringEventType
  ) => void;
  // Admin actions
  addOrganization: (org: Organization) => void;
  addExamination: (exam: Examination) => void;
  upsertRecruitment: (rec: Recruitment) => void;
  archiveRecruitment: (recruitmentId: string) => void;
  resetAllDemoData: () => void;
}

const ExamProfileContext = createContext<ExamProfileContextValue | null>(null);

export function ExamProfileProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);

  const [catalog, setCatalog] = useState<AdminCatalogState>({
    organizations: ORGANIZATIONS,
    examinations: EXAMINATIONS,
    recruitments: RECRUITMENTS,
  });

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [applications, setApplications] = useState<UserApplication[]>(DEFAULT_APPLICATIONS);
  const [documents, setDocuments] = useState<UserDocumentMetadata[]>(DEFAULT_DOCUMENTS);
  const [notifications, setNotifications] = useState<UserNotification[]>(DEFAULT_NOTIFICATIONS);
  const [bookmarks, setBookmarks] = useState<string[]>(DEFAULT_BOOKMARKS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [monitoredSources, setMonitoredSources] = useState<MonitoredOfficialSource[]>(
    DEFAULT_MONITORED_SOURCES
  );
  const [officialEvents, setOfficialEvents] =
    useState<OfficialRecruitmentEvent[]>(DEFAULT_OFFICIAL_EVENTS);
  const [sourceCheckLogs, setSourceCheckLogs] = useState<SourceCheckLog[]>(DEFAULT_CHECK_LOGS);
  const [confirmationPrompts, setConfirmationPrompts] = useState<StudentConfirmationPrompt[]>(
    DEFAULT_CONFIRMATION_PROMPTS
  );
  const [confirmationResponses, setConfirmationResponses] = useState<StudentConfirmationResponse[]>(
    DEFAULT_CONFIRMATION_RESPONSES
  );
  const [watchlist, setWatchlist] = useState<UserWatchlistItem[]>([
    {
      id: "wl-demo-1",
      userId: DEFAULT_USER_PROFILE.id,
      recruitmentId: "rec-bpsc-71-cce",
      addedAt: "2026-11-28T10:00:00Z",
    },
    {
      id: "wl-demo-2",
      userId: DEFAULT_USER_PROFILE.id,
      recruitmentId: "rec-bssc-4-cgl",
      addedAt: "2026-11-29T12:00:00Z",
    },
  ]);
  const [reminders, setReminders] = useState<UserReminder[]>([
    {
      id: "rem-demo-1",
      userId: DEFAULT_USER_PROFILE.id,
      recruitmentId: "rec-bpsc-71-cce",
      title: "Submit BPSC 71st CCE Form",
      reminderDate: "2026-12-18",
      note: "Upload renewed OBC-NCL certificate before deadline.",
      createdAt: "2026-11-30T09:00:00Z",
    },
  ]);
  const [postPreferences, setPostPreferences] = useState<UserPostPreference[]>([]);
  const [timelineEntries, setTimelineEntries] = useState<TrackingTimelineEntry[]>([
    {
      id: "tl-demo-1",
      recruitmentId: "rec-ssc-cgl-2026",
      applicationId: "app-demo-1",
      title: "Application Marked as Submitted",
      detail: "Application #SSC26-9948102 recorded by student.",
      kind: "USER_ACTION",
      timestamp: "2026-11-24T10:30:00Z",
    },
    {
      id: "tl-demo-2",
      recruitmentId: "rec-rrb-ntpc-2026",
      applicationId: "app-demo-3",
      title: "Official Event: Exam City Released",
      detail: "Pending student confirmation on exam city check.",
      kind: "OFFICIAL_EVENT",
      timestamp: "2026-12-01T18:05:00Z",
    },
  ]);
  const [cmsPosts, setCmsPosts] = useState<RecruitmentPost[]>(RECRUITMENT_POSTS);
  const [cmsImportHistory, setCmsImportHistory] = useState<CmsImportHistoryRecord[]>([]);
  const [cmsWorkflowStates, setCmsWorkflowStates] = useState<
    Record<string, PublishingWorkflowState>
  >({});
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: "aud-init-1",
      actorId: "admin@examprofile.in",
      actorRole: "VERIFIER",
      action: "SEED_INITIALIZED",
      entityType: "SYSTEM",
      entityId: "catalog-v1",
      detail: "Initialized 11 organisations, 22 examinations, and 22 demo recruitment cycles.",
      timestamp: "2026-12-01T09:00:00Z",
    },
  ]);

  useEffect(() => {
    queueMicrotask(() => {
      const savedCatalog = readFromStorage<AdminCatalogState | null>(
        STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES,
        null
      );
      if (savedCatalog) {
        setCatalog(savedCatalog);
      }
      setProfile(readFromStorage(STORAGE_KEYS.USER_PROFILE, DEFAULT_USER_PROFILE));
      setApplications(readFromStorage(STORAGE_KEYS.APPLICATIONS, DEFAULT_APPLICATIONS));
      setDocuments(readFromStorage(STORAGE_KEYS.DOCUMENTS, DEFAULT_DOCUMENTS));
      setNotifications(readFromStorage(STORAGE_KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATIONS));
      setBookmarks(readFromStorage(STORAGE_KEYS.BOOKMARKS, DEFAULT_BOOKMARKS));
      setSettings(readFromStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS));
      setMonitoredSources(
        readFromStorage(STORAGE_KEYS.MONITORED_SOURCES, DEFAULT_MONITORED_SOURCES)
      );
      setOfficialEvents(readFromStorage(STORAGE_KEYS.OFFICIAL_EVENTS, DEFAULT_OFFICIAL_EVENTS));
      setSourceCheckLogs(readFromStorage(STORAGE_KEYS.SOURCE_CHECK_LOGS, DEFAULT_CHECK_LOGS));
      setConfirmationPrompts(
        readFromStorage(STORAGE_KEYS.CONFIRMATION_PROMPTS, DEFAULT_CONFIRMATION_PROMPTS)
      );
      setConfirmationResponses(
        readFromStorage(STORAGE_KEYS.CONFIRMATION_RESPONSES, DEFAULT_CONFIRMATION_RESPONSES)
      );
      const savedCmsPosts = readFromStorage<RecruitmentPost[] | null>(
        STORAGE_KEYS.CMS_POSTS,
        null
      );
      if (savedCmsPosts) setCmsPosts(savedCmsPosts);
      const savedImportHistory = readFromStorage<CmsImportHistoryRecord[] | null>(
        STORAGE_KEYS.CMS_IMPORT_HISTORY,
        null
      );
      if (savedImportHistory) setCmsImportHistory(savedImportHistory);
      const savedWf = readFromStorage<Record<string, PublishingWorkflowState> | null>(
        STORAGE_KEYS.CMS_WORKFLOW_STATES,
        null
      );
      if (savedWf) setCmsWorkflowStates(savedWf);
      const savedAudit = readFromStorage<AuditLogEntry[] | null>(STORAGE_KEYS.AUDIT_LOGS, null);
      if (savedAudit) setAuditLogs(savedAudit);
      const savedWatchlist = readFromStorage<UserWatchlistItem[] | null>(
        STORAGE_KEYS.WATCHLIST,
        null
      );
      if (savedWatchlist) setWatchlist(savedWatchlist);
      const savedReminders = readFromStorage<UserReminder[] | null>(
        STORAGE_KEYS.REMINDERS,
        null
      );
      if (savedReminders) setReminders(savedReminders);
      const savedPrefs = readFromStorage<UserPostPreference[] | null>(
        STORAGE_KEYS.POST_PREFERENCES,
        null
      );
      if (savedPrefs) setPostPreferences(savedPrefs);
      const savedTimeline = readFromStorage<TrackingTimelineEntry[] | null>(
        STORAGE_KEYS.TRACKING_TIMELINE,
        null
      );
      if (savedTimeline) setTimelineEntries(savedTimeline);
      setHydrated(true);
    });

    let active = true;
    fetch("/api/profile", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.profile) {
          setProfile(mapApiProfileToUserProfile(data.profile));
        }
      })
      .catch(() => {
        // Ignore when unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  // Hydrate live catalog from PostgreSQL APIs so all consumers see authoritative DB data
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    Promise.all([
      fetch("/api/v1/organizations").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/v1/examinations").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/v1/recruitments?limit=50").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([orgRes, examRes, recRes]) => {
      if (cancelled) return;
      const orgs = orgRes?.data as Organization[] | undefined;
      const exams = examRes?.data as Examination[] | undefined;
      const recs = recRes?.data as Recruitment[] | undefined;
      if (orgs?.length || exams?.length || recs?.length) {
        setCatalog((prev) => ({
          organizations: orgs && orgs.length > 0 ? orgs : prev.organizations,
          examinations: exams && exams.length > 0 ? exams : prev.examinations,
          recruitments: recs && recs.length > 0 ? recs : prev.recruitments,
        }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateProfile = (next: UserProfile) => {
    setProfile(next);
    writeToStorage(STORAGE_KEYS.USER_PROFILE, next);
  };

  const toggleBookmark = (recruitmentId: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(recruitmentId)
        ? prev.filter((id) => id !== recruitmentId)
        : [...prev, recruitmentId];
      writeToStorage(STORAGE_KEYS.BOOKMARKS, next);
      return next;
    });
  };

  const upsertApplication = (app: UserApplication) => {
    setApplications((prev) => {
      const exists = prev.some((a) => a.id === app.id);
      const next = exists ? prev.map((a) => (a.id === app.id ? app : a)) : [app, ...prev];
      writeToStorage(STORAGE_KEYS.APPLICATIONS, next);
      return next;
    });
  };

  const deleteApplication = (applicationId: string) => {
    setApplications((prev) => {
      const next = prev.filter((a) => a.id !== applicationId);
      writeToStorage(STORAGE_KEYS.APPLICATIONS, next);
      return next;
    });
  };

  const addDocument = (doc: UserDocumentMetadata) => {
    setDocuments((prev) => {
      const next = [doc, ...prev];
      // Strip temporary previewUrl before persisting to localStorage
      const serializable = next.map((d) => {
        const copy = { ...d };
        delete copy.previewUrl;
        return copy;
      });
      writeToStorage(STORAGE_KEYS.DOCUMENTS, serializable);
      return next;
    });
  };

  const deleteDocument = (docId: string) => {
    setDocuments((prev) => {
      const next = prev.filter((d) => d.id !== docId);
      const serializable = next.map((d) => {
        const copy = { ...d };
        delete copy.previewUrl;
        return copy;
      });
      writeToStorage(STORAGE_KEYS.DOCUMENTS, serializable);
      return next;
    });
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      writeToStorage(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      writeToStorage(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, dismissed: true, read: true } : n));
      writeToStorage(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
  };

  const answerConfirmationPrompt = (promptId: string, option: ConfirmationOption) => {
    const targetPrompt = confirmationPrompts.find((p) => p.id === promptId);
    if (!targetPrompt) return;

    const { auditResponse, updatedApplications } = applyStudentConfirmation({
      prompt: targetPrompt,
      selectedOption: option,
      applications,
    });

    setApplications(updatedApplications);
    writeToStorage(STORAGE_KEYS.APPLICATIONS, updatedApplications);

    setConfirmationPrompts((prev) => {
      const next = prev.map((p) =>
        p.id === promptId ? { ...p, status: "ANSWERED" as const } : p
      );
      writeToStorage(STORAGE_KEYS.CONFIRMATION_PROMPTS, next);
      return next;
    });

    setConfirmationResponses((prev) => {
      const next = [auditResponse, ...prev];
      writeToStorage(STORAGE_KEYS.CONFIRMATION_RESPONSES, next);
      return next;
    });
  };

  const dismissConfirmationPrompt = (promptId: string) => {
    setConfirmationPrompts((prev) => {
      const next = prev.map((p) =>
        p.id === promptId ? { ...p, status: "DISMISSED" as const } : p
      );
      writeToStorage(STORAGE_KEYS.CONFIRMATION_PROMPTS, next);
      return next;
    });
  };

  const addMonitoredSource = (source: MonitoredOfficialSource) => {
    setMonitoredSources((prev) => {
      const next = [source, ...prev];
      writeToStorage(STORAGE_KEYS.MONITORED_SOURCES, next);
      return next;
    });
  };

  const updateMonitoredSource = (source: MonitoredOfficialSource) => {
    setMonitoredSources((prev) => {
      const next = prev.map((s) => (s.id === source.id ? source : s));
      writeToStorage(STORAGE_KEYS.MONITORED_SOURCES, next);
      return next;
    });
  };

  const runSourceCheck = async (sourceId: string): Promise<SourceCheckLog> => {
    const source = monitoredSources.find((s) => s.id === sourceId);
    const now = new Date().toISOString();
    if (!source) {
      const failLog: SourceCheckLog = {
        id: `log-${Date.now()}`,
        sourceId,
        sourceUrl: "",
        checkedAt: now,
        status: "FAILED",
        detectedEventsCount: 0,
        errorMessage: "Configured source not found.",
      };
      return failLog;
    }

    try {
      const res = await fetch("/api/monitoring/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId: source.id, url: source.url }),
      });
      const data = (await res.json()) as {
        status: "OK" | "FAILED";
        httpStatus?: number | null;
        errorMessage?: string;
        checkedAt?: string;
      };

      const log: SourceCheckLog = {
        id: `log-${Date.now()}`,
        sourceId: source.id,
        sourceUrl: source.url,
        checkedAt: data.checkedAt ?? now,
        status: data.status,
        httpStatus: data.httpStatus ?? null,
        detectedEventsCount: 0,
        errorMessage: data.errorMessage ?? null,
      };

      updateMonitoredSource({
        ...source,
        lastCheckedAt: log.checkedAt,
        lastCheckStatus: log.status,
        lastHttpStatus: log.httpStatus,
        lastError: log.errorMessage ?? null,
      });

      setSourceCheckLogs((prev) => {
        const next = [log, ...prev].slice(0, 50);
        writeToStorage(STORAGE_KEYS.SOURCE_CHECK_LOGS, next);
        return next;
      });

      return log;
    } catch (err) {
      const log: SourceCheckLog = {
        id: `log-${Date.now()}`,
        sourceId: source.id,
        sourceUrl: source.url,
        checkedAt: now,
        status: "FAILED",
        httpStatus: null,
        detectedEventsCount: 0,
        errorMessage: err instanceof Error ? err.message : "Network error calling monitor API",
      };
      updateMonitoredSource({
        ...source,
        lastCheckedAt: now,
        lastCheckStatus: "FAILED",
        lastHttpStatus: null,
        lastError: log.errorMessage ?? null,
      });
      setSourceCheckLogs((prev) => {
        const next = [log, ...prev].slice(0, 50);
        writeToStorage(STORAGE_KEYS.SOURCE_CHECK_LOGS, next);
        return next;
      });
      return log;
    }
  };

  const publishOfficialEvent = (input: {
    recruitmentId: string;
    organizationId: string;
    sourceId: string;
    officialSourceUrl: string;
    sourceOrganization: string;
    publicationTimestamp: string | null;
    eventType: MonitoringEventType;
    title: string;
    summary: string;
    verificationStatus: VerificationStatus;
  }): { created: boolean; duplicate: boolean } => {
    const fp = computeEventFingerprint({
      recruitmentId: input.recruitmentId,
      eventType: input.eventType,
      title: input.title,
      officialSourceUrl: input.officialSourceUrl,
    });

    if (officialEvents.some((e) => e.eventFingerprint === fp)) {
      return { created: false, duplicate: true };
    }

    const event: OfficialRecruitmentEvent = {
      id: `ev-${Date.now()}`,
      ...input,
      detectionTimestamp: new Date().toISOString(),
      eventFingerprint: fp,
    };

    setOfficialEvents((prev) => {
      const next = [event, ...prev];
      writeToStorage(STORAGE_KEYS.OFFICIAL_EVENTS, next);
      return next;
    });

    // Match to tracking student
    const rec = catalog.recruitments.find((r) => r.id === event.recruitmentId);
    if (rec) {
      const { notification, prompt } = matchEventToStudent({
        userId: profile.id,
        event,
        recruitmentTitle: rec.title,
        recruitmentSlug: rec.slug,
        applications,
        bookmarks,
        existingPrompts: confirmationPrompts,
        existingResponses: confirmationResponses,
        existingNotifications: notifications,
      });

      if (notification) {
        setNotifications((prev) => {
          const next = [notification, ...prev];
          writeToStorage(STORAGE_KEYS.NOTIFICATIONS, next);
          return next;
        });
      }
      if (prompt) {
        setConfirmationPrompts((prev) => {
          const next = [prompt, ...prev];
          writeToStorage(STORAGE_KEYS.CONFIRMATION_PROMPTS, next);
          return next;
        });
        // Update pendingConfirmationEventId & officialEventStatus on tracked application without changing student-reported status
        setApplications((prev) => {
          const next = prev.map((a) =>
            a.recruitmentId === event.recruitmentId
              ? {
                  ...a,
                  officialEventStatus: event.eventType,
                  pendingConfirmationEventId: event.id,
                }
              : a
          );
          writeToStorage(STORAGE_KEYS.APPLICATIONS, next);
          return next;
        });
      }
    }

    return { created: true, duplicate: false };
  };

  const verifyOfficialEvent = (
    eventId: string,
    verificationStatus: VerificationStatus,
    eventType?: MonitoringEventType
  ) => {
    setOfficialEvents((prev) => {
      const next = prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              verificationStatus,
              eventType: eventType ?? e.eventType,
            }
          : e
      );
      writeToStorage(STORAGE_KEYS.OFFICIAL_EVENTS, next);
      return next;
    });
  };

  const updateSettings = (nextPartial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...nextPartial };
      writeToStorage(STORAGE_KEYS.SETTINGS, next);
      return next;
    });
  };

  const markAsApplied = (input: {
    recruitmentId: string;
    applicationNumber?: string;
    registrationNumber?: string;
    applicationDate?: string;
    feePaid?: number;
    notes?: string;
  }): { created: boolean; duplicate: boolean; application: UserApplication } => {
    const existing = applications.find(
      (a) => a.recruitmentId === input.recruitmentId && a.status !== "INTERESTED" && a.status !== "NOT_APPLIED"
    );
    if (existing) {
      return { created: false, duplicate: true, application: existing };
    }

    const now = new Date().toISOString();
    const draftExisting = applications.find((a) => a.recruitmentId === input.recruitmentId);
    const newApp: UserApplication = {
      id: draftExisting?.id ?? `app-${Date.now()}`,
      recruitmentId: input.recruitmentId,
      status: "APPLIED",
      officialEventStatus: draftExisting?.officialEventStatus ?? null,
      lastConfirmationAt: now,
      pendingConfirmationEventId: draftExisting?.pendingConfirmationEventId ?? null,
      applicationNumber: input.applicationNumber?.trim() ?? "",
      registrationNumber: input.registrationNumber?.trim() ?? "",
      applicationDate: input.applicationDate || now.slice(0, 10),
      feePaid: input.feePaid ?? 0,
      notes: input.notes?.trim() ?? "",
      attachedDocIds: draftExisting?.attachedDocIds ?? [],
      updatedAt: now,
    };

    upsertApplication(newApp);

    // Ensure Interested/Watchlist never mixes with Applied
    setWatchlist((prev) => {
      const next = prev.filter((w) => w.recruitmentId !== input.recruitmentId);
      writeToStorage(STORAGE_KEYS.WATCHLIST, next);
      return next;
    });

    // Add timeline entry
    const entry: TrackingTimelineEntry = {
      id: `tl-${Date.now()}`,
      recruitmentId: input.recruitmentId,
      applicationId: newApp.id,
      title: "Marked as Applied",
      detail: newApp.applicationNumber
        ? `Confirmed submission (App #${newApp.applicationNumber}).`
        : "Confirmed application submission.",
      kind: "USER_ACTION",
      timestamp: now,
    };
    setTimelineEntries((prev) => {
      const next = [entry, ...prev];
      writeToStorage(STORAGE_KEYS.TRACKING_TIMELINE, next);
      return next;
    });

    return { created: true, duplicate: false, application: newApp };
  };

  const addToWatchlist = (recruitmentId: string) => {
    if (watchlist.some((w) => w.recruitmentId === recruitmentId)) return;
    const item: UserWatchlistItem = {
      id: `wl-${Date.now()}`,
      userId: profile.id,
      recruitmentId,
      addedAt: new Date().toISOString(),
    };
    setWatchlist((prev) => {
      const next = [item, ...prev];
      writeToStorage(STORAGE_KEYS.WATCHLIST, next);
      return next;
    });
  };

  const removeFromWatchlist = (recruitmentId: string) => {
    setWatchlist((prev) => {
      const next = prev.filter((w) => w.recruitmentId !== recruitmentId);
      writeToStorage(STORAGE_KEYS.WATCHLIST, next);
      return next;
    });
  };

  const addReminder = (input: {
    recruitmentId: string;
    title: string;
    reminderDate: string;
    note?: string;
  }) => {
    const rem: UserReminder = {
      id: `rem-${Date.now()}`,
      userId: profile.id,
      recruitmentId: input.recruitmentId,
      title: input.title,
      reminderDate: input.reminderDate,
      note: input.note,
      createdAt: new Date().toISOString(),
    };
    setReminders((prev) => {
      const next = [rem, ...prev];
      writeToStorage(STORAGE_KEYS.REMINDERS, next);
      return next;
    });
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => {
      const next = prev.filter((r) => r.id !== id);
      writeToStorage(STORAGE_KEYS.REMINDERS, next);
      return next;
    });
  };

  const savePostPreferenceDraft = (recruitmentId: string, rankedPostIds: string[]) => {
    const now = new Date().toISOString();
    setPostPreferences((prev) => {
      const exists = prev.some((p) => p.recruitmentId === recruitmentId);
      const next = exists
        ? prev.map((p) =>
            p.recruitmentId === recruitmentId
              ? { ...p, rankedPostIds, status: "DRAFT" as const, updatedAt: now }
              : p
          )
        : [
            {
              id: `pref-${Date.now()}`,
              userId: profile.id,
              recruitmentId,
              rankedPostIds,
              status: "DRAFT" as const,
              confirmedAt: null,
              updatedAt: now,
            },
            ...prev,
          ];
      writeToStorage(STORAGE_KEYS.POST_PREFERENCES, next);
      return next;
    });
  };

  const submitPostPreferences = (recruitmentId: string, rankedPostIds: string[]) => {
    const now = new Date().toISOString();
    setPostPreferences((prev) => {
      const exists = prev.some((p) => p.recruitmentId === recruitmentId);
      const next = exists
        ? prev.map((p) =>
            p.recruitmentId === recruitmentId
              ? {
                  ...p,
                  rankedPostIds,
                  status: "OFFICIALLY_SUBMITTED" as const,
                  confirmedAt: now,
                  updatedAt: now,
                }
              : p
          )
        : [
            {
              id: `pref-${Date.now()}`,
              userId: profile.id,
              recruitmentId,
              rankedPostIds,
              status: "OFFICIALLY_SUBMITTED" as const,
              confirmedAt: now,
              updatedAt: now,
            },
            ...prev,
          ];
      writeToStorage(STORAGE_KEYS.POST_PREFERENCES, next);
      return next;
    });
  };

  const addOrganization = (org: Organization) => {
    setCatalog((prev) => {
      const next = { ...prev, organizations: [org, ...prev.organizations] };
      writeToStorage(STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES, next);
      return next;
    });
  };

  const recordAuditLog = (entry: Omit<AuditLogEntry, "id" | "timestamp">) => {
    const full: AuditLogEntry = {
      ...entry,
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => {
      const next = [full, ...prev].slice(0, 100);
      writeToStorage(STORAGE_KEYS.AUDIT_LOGS, next);
      return next;
    });
  };

  const updateOrganization = (org: Organization) => {
    setCatalog((prev) => {
      const next = {
        ...prev,
        organizations: prev.organizations.map((o) => (o.id === org.id ? org : o)),
      };
      writeToStorage(STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES, next);
      return next;
    });
    recordAuditLog({
      actorId: profile.email,
      actorRole: "ADMIN",
      action: "UPDATE_ORGANISATION",
      entityType: "Organization",
      entityId: org.id,
      detail: `Updated organisation ${org.name} (${org.slug})`,
    });
  };

  const updateExamination = (exam: Examination) => {
    setCatalog((prev) => {
      const next = {
        ...prev,
        examinations: prev.examinations.map((e) => (e.id === exam.id ? exam : e)),
      };
      writeToStorage(STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES, next);
      return next;
    });
    recordAuditLog({
      actorId: profile.email,
      actorRole: "ADMIN",
      action: "UPDATE_EXAMINATION",
      entityType: "Examination",
      entityId: exam.id,
      detail: `Updated examination ${exam.name} (${exam.slug})`,
    });
  };

  const addExamination = (exam: Examination) => {
    setCatalog((prev) => {
      const next = { ...prev, examinations: [exam, ...prev.examinations] };
      writeToStorage(STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES, next);
      return next;
    });
  };

  const upsertRecruitment = (rec: Recruitment) => {
    setCatalog((prev) => {
      const exists = prev.recruitments.some((r) => r.id === rec.id);
      const nextRecs = exists
        ? prev.recruitments.map((r) => (r.id === rec.id ? rec : r))
        : [rec, ...prev.recruitments];
      const next = { ...prev, recruitments: nextRecs };
      writeToStorage(STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES, next);
      return next;
    });
  };

  const archiveRecruitment = (recruitmentId: string) => {
    setCatalog((prev) => {
      const nextRecs = prev.recruitments.map((r) =>
        r.id === recruitmentId ? { ...r, status: "ARCHIVED" as const } : r
      );
      const next = { ...prev, recruitments: nextRecs };
      writeToStorage(STORAGE_KEYS.ADMIN_CATALOG_OVERRIDES, next);
      return next;
    });
  };

  const resetAllDemoData = () => {
    clearUserStorage();
    setCatalog({
      organizations: ORGANIZATIONS,
      examinations: EXAMINATIONS,
      recruitments: RECRUITMENTS,
    });
    setProfile(DEFAULT_USER_PROFILE);
    setApplications(DEFAULT_APPLICATIONS);
    setDocuments(DEFAULT_DOCUMENTS);
    setNotifications(DEFAULT_NOTIFICATIONS);
    setBookmarks(DEFAULT_BOOKMARKS);
    setSettings(DEFAULT_SETTINGS);
    setMonitoredSources(DEFAULT_MONITORED_SOURCES);
    setOfficialEvents(DEFAULT_OFFICIAL_EVENTS);
    setSourceCheckLogs(DEFAULT_CHECK_LOGS);
    setConfirmationPrompts(DEFAULT_CONFIRMATION_PROMPTS);
    setConfirmationResponses(DEFAULT_CONFIRMATION_RESPONSES);
    setCmsPosts(RECRUITMENT_POSTS);
    setCmsImportHistory([]);
    setCmsWorkflowStates({});
  };

  const runCmsImport = (params: {
    doc: CmsRecruitmentDocument;
    mode: CmsImportMode;
    selectedSections: CmsSectionKey[];
    fileName: string;
  }): CmsImportHistoryRecord => {
    const { recruitment, posts, importRecord } = executeCmsImport({
      ...params,
      existingRecruitments: catalog.recruitments,
      existingPosts: cmsPosts,
      adminUser: profile.email,
    });

    upsertRecruitment(recruitment);

    setCmsPosts((prev) => {
      const otherCyclePosts = prev.filter((p) => p.recruitmentId !== recruitment.id);
      const next = [...posts, ...otherCyclePosts];
      writeToStorage(STORAGE_KEYS.CMS_POSTS, next);
      return next;
    });

    setCmsImportHistory((prev) => {
      const next = [importRecord, ...prev];
      writeToStorage(STORAGE_KEYS.CMS_IMPORT_HISTORY, next);
      return next;
    });

    setCmsWorkflowStates((prev) => {
      const next = { ...prev, [recruitment.id]: importRecord.workflowState };
      writeToStorage(STORAGE_KEYS.CMS_WORKFLOW_STATES, next);
      return next;
    });

    return importRecord;
  };

  const rollbackCmsImport = (
    importId: string,
    forceReconcile = false
  ): { success: boolean; conflict: boolean; message: string } => {
    const target = cmsImportHistory.find((h) => h.id === importId);
    if (!target) {
      return { success: false, conflict: false, message: "Import record not found." };
    }
    if (target.rolledBackAt) {
      return { success: false, conflict: false, message: "Import was already rolled back." };
    }

    const newerImports = cmsImportHistory.some(
      (h) =>
        h.recruitmentCycleId === target.recruitmentCycleId &&
        h.id !== target.id &&
        !h.rolledBackAt &&
        h.timestamp > target.timestamp
    );

    if (newerImports && !forceReconcile) {
      return {
        success: false,
        conflict: true,
        message:
          "Newer edits exist for this recruitment cycle. Confirm reconciliation to proceed with rollback.",
      };
    }

    if (target.previousRecruitmentSnapshot) {
      upsertRecruitment(target.previousRecruitmentSnapshot);
    } else {
      archiveRecruitment(target.recruitmentCycleId);
    }

    setCmsPosts((prev) => {
      const others = prev.filter((p) => p.recruitmentId !== target.recruitmentCycleId);
      const next = [...target.previousPostsSnapshot, ...others];
      writeToStorage(STORAGE_KEYS.CMS_POSTS, next);
      return next;
    });

    setCmsImportHistory((prev) => {
      const next = prev.map((h) =>
        h.id === importId ? { ...h, rolledBackAt: new Date().toISOString() } : h
      );
      writeToStorage(STORAGE_KEYS.CMS_IMPORT_HISTORY, next);
      return next;
    });

    return {
      success: true,
      conflict: false,
      message: `Rolled back import ${target.id} cleanly.`,
    };
  };

  const setCycleWorkflowState = (cycleId: string, state: PublishingWorkflowState) => {
    setCmsWorkflowStates((prev) => {
      const next = { ...prev, [cycleId]: state };
      writeToStorage(STORAGE_KEYS.CMS_WORKFLOW_STATES, next);
      return next;
    });
  };

  return (
    <ExamProfileContext.Provider
      value={{
        hydrated,
        organizations: catalog.organizations,
        examinations: catalog.examinations,
        recruitments: catalog.recruitments,
        profile,
        applications,
        documents,
        notifications,
        bookmarks,
        settings,
        monitoredSources,
        officialEvents,
        sourceCheckLogs,
        confirmationPrompts,
        confirmationResponses,
        watchlist,
        reminders,
        postPreferences,
        timelineEntries,
        cmsPosts,
        cmsImportHistory,
        cmsWorkflowStates,
        auditLogs,
        recordAuditLog,
        updateOrganization,
        updateExamination,
        runCmsImport,
        rollbackCmsImport,
        setCycleWorkflowState,
        updateProfile,
        toggleBookmark,
        markAsApplied,
        addToWatchlist,
        removeFromWatchlist,
        addReminder,
        deleteReminder,
        savePostPreferenceDraft,
        submitPostPreferences,
        upsertApplication,
        deleteApplication,
        addDocument,
        deleteDocument,
        markNotificationRead,
        markAllNotificationsRead,
        dismissNotification,
        updateSettings,
        answerConfirmationPrompt,
        dismissConfirmationPrompt,
        addMonitoredSource,
        updateMonitoredSource,
        runSourceCheck,
        publishOfficialEvent,
        verifyOfficialEvent,
        addOrganization,
        addExamination,
        upsertRecruitment,
        archiveRecruitment,
        resetAllDemoData,
      }}
    >
      {children}
    </ExamProfileContext.Provider>
  );
}

export function useExamProfile() {
  const ctx = useContext(ExamProfileContext);
  if (!ctx) {
    throw new Error("useExamProfile must be used within ExamProfileProvider");
  }
  return ctx;
}
