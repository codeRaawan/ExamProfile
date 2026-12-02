export const STORAGE_KEYS = {
  USER_PROFILE: "examprofile_user_profile_v1",
  APPLICATIONS: "examprofile_user_applications_v1",
  DOCUMENTS: "examprofile_user_documents_v1",
  NOTIFICATIONS: "examprofile_user_notifications_v1",
  BOOKMARKS: "examprofile_user_bookmarks_v1",
  SETTINGS: "examprofile_app_settings_v1",
  ADMIN_CATALOG_OVERRIDES: "examprofile_admin_catalog_v1",
  MONITORED_SOURCES: "examprofile_monitored_sources_v1",
  OFFICIAL_EVENTS: "examprofile_official_events_v1",
  SOURCE_CHECK_LOGS: "examprofile_source_check_logs_v1",
  CONFIRMATION_PROMPTS: "examprofile_confirmation_prompts_v1",
  CONFIRMATION_RESPONSES: "examprofile_confirmation_responses_v1",
  WATCHLIST: "examprofile_user_watchlist_v1",
  REMINDERS: "examprofile_user_reminders_v1",
  POST_PREFERENCES: "examprofile_user_post_preferences_v1",
  TRACKING_TIMELINE: "examprofile_tracking_timeline_v1",
  CMS_POSTS: "examprofile_cms_posts_v1",
  CMS_IMPORT_HISTORY: "examprofile_cms_import_history_v1",
  CMS_WORKFLOW_STATES: "examprofile_cms_workflow_states_v1",
  AUDIT_LOGS: "examprofile_admin_audit_logs_v1",
} as const;

export function readFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeToStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

export function clearUserStorage(): void {
  if (typeof window === "undefined") return;
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  });
}
