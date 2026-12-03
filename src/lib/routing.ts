/**
 * Validates a post-login redirect path to prevent open redirects.
 * Only allows internal relative paths starting with a single '/'.
 */
export function isSafeRedirectPath(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//")) return null;
  if (trimmed.includes("\\") || trimmed.includes("@")) return null;
  if (/^\/(login|register|logout)(\?|$)/i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export const PROTECTED_CANDIDATE_PREFIXES = [
  "/dashboard",
  "/profile",
  "/notifications",
  "/jobs",
  "/eligibility",
  "/calendar",
  "/syllabus",
  "/intelligence",
  "/applications",
  "/documents",
  "/my-jobs",
  "/workspace",
  "/settings",
] as const;

export function isProtectedCandidatePath(pathname: string): boolean {
  return PROTECTED_CANDIDATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
