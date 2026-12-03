import type { Metadata } from "next";

export interface SeoRecruitmentRecord {
  slug: string;
  title: string;
  year: number;
  summary: string;
  department: string;
  state: string;
  status: string;
  verificationStatus: string;
  isDemoData: boolean;
  notificationDate: Date | string;
  applicationEnd: Date | string;
  basicPay?: number | null;
  totalVacancies?: number | null;
  examination?: {
    shortName: string;
    name: string;
    organization?: {
      shortName: string;
      name: string;
      website?: string | null;
    } | null;
  } | null;
  profileConfig?: {
    workflowStatus?: string | null;
    publishedConfig?: unknown;
  } | null;
}

const SLUG_REGEX = /^[a-z0-9][a-z0-9-_]*$/i;

export function isIndexableRecruitment(rec: SeoRecruitmentRecord | null | undefined): boolean {
  if (!rec) return false;
  if (!SLUG_REGEX.test(rec.slug)) return false;
  if (rec.status === "ARCHIVED" || rec.status === "CANCELLED") return false;
  if (rec.profileConfig && rec.profileConfig.workflowStatus !== "PUBLISHED" && !rec.profileConfig.publishedConfig) {
    return false;
  }
  return true;
}

export function buildRecruitmentMetadata(
  rec: SeoRecruitmentRecord | null | undefined,
  baseUrl: string
): Metadata {
  if (!rec || !isIndexableRecruitment(rec)) {
    return {
      title: "Recruitment Profile Not Available | ExamProfile",
      description: "This recruitment profile is unavailable or not yet published.",
      robots: { index: false, follow: false },
    };
  }

  const orgShort = rec.examination?.organization?.shortName;
  const orgPrefix = orgShort ? `${orgShort} — ` : "";
  const title = `${rec.title} | ${orgPrefix}ExamProfile`;
  const description = rec.summary
    ? rec.summary.slice(0, 160)
    : `${rec.title} (${rec.year}) recruitment details, posts, eligibility, syllabus, and official sources on ExamProfile.`;
  const canonicalUrl = `${baseUrl}/jobs/${encodeURIComponent(rec.slug)}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "article",
      siteName: "ExamProfile",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export function safeSerializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export function buildOrganizationJsonLd(baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ExamProfile",
    url: baseUrl,
  };
}

export function buildWebsiteJsonLd(baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ExamProfile",
    url: baseUrl,
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Generates JobPosting JSON-LD ONLY when the recruitment is VERIFIED, ACTIVE, non-demo, and complete.
 */
export function buildJobPostingJsonLd(
  rec: SeoRecruitmentRecord | null | undefined,
  baseUrl: string
) {
  if (!rec || !isIndexableRecruitment(rec)) return null;
  if (rec.verificationStatus !== "VERIFIED") return null;
  if (rec.status !== "ACTIVE") return null;
  if (rec.isDemoData) return null;

  const orgName = rec.examination?.organization?.name;
  if (!orgName || !rec.notificationDate || !rec.applicationEnd) return null;

  const datePosted = new Date(rec.notificationDate);
  const validThrough = new Date(rec.applicationEnd);
  if (Number.isNaN(datePosted.getTime()) || Number.isNaN(validThrough.getTime())) return null;
  if (validThrough.getTime() < Date.now()) return null;

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: rec.title,
    description: rec.summary,
    datePosted: datePosted.toISOString(),
    validThrough: validThrough.toISOString(),
    hiringOrganization: {
      "@type": "Organization",
      name: orgName,
      ...(rec.examination?.organization?.website
        ? { sameAs: rec.examination.organization.website }
        : {}),
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressRegion: rec.state || "All India",
        addressCountry: "IN",
      },
    },
    url: `${baseUrl}/jobs/${encodeURIComponent(rec.slug)}`,
  };
}
