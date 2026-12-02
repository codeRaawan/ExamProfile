import {
  CmsRecruitmentDocument,
  cmsRecruitmentDocumentSchema,
  SUPPORTED_SCHEMA_VERSIONS,
} from "@/lib/cms/schema";
import { Recruitment } from "@/types/examprofile";

import { CmsImportMode } from "@/lib/cms/importer";

export interface ValidationIssue {
  level: 1 | 2 | 3 | 4 | 5;
  severity: "ERROR" | "WARNING" | "INFO";
  path: string;
  message: string;
}

export interface CmsValidationReport {
  validSyntax: boolean;
  validSchema: boolean;
  publicationReady: boolean;
  syntaxErrorLine?: number;
  parsed?: CmsRecruitmentDocument;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  info: ValidationIssue[];
}

function extractJsonErrorLine(raw: string, errMessage: string): number | undefined {
  const posMatch = errMessage.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    return raw.slice(0, pos).split("\n").length;
  }
  const lineMatch = errMessage.match(/line\s+(\d+)/i);
  if (lineMatch) {
    return Number(lineMatch[1]);
  }
  return undefined;
}

export function validateCmsJson(
  rawJson: string,
  options: {
    mode?: CmsImportMode;
    existingRecruitments?: Recruitment[];
  } = {}
): CmsValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const info: ValidationIssue[] = [];
  const mode = options.mode ?? "CREATE";
  const existing = options.existingRecruitments ?? [];

  // LEVEL 1: JSON Syntax
  let rawObj: unknown;
  try {
    rawObj = JSON.parse(rawJson);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Malformed JSON";
    const line = extractJsonErrorLine(rawJson, msg);
    errors.push({
      level: 1,
      severity: "ERROR",
      path: "$",
      message: line ? `JSON syntax error at line ${line}: ${msg}` : `JSON syntax error: ${msg}`,
    });
    return {
      validSyntax: false,
      validSchema: false,
      publicationReady: false,
      syntaxErrorLine: line,
      errors,
      warnings,
      info,
    };
  }

  if (typeof rawObj !== "object" || rawObj === null || Array.isArray(rawObj)) {
    errors.push({
      level: 1,
      severity: "ERROR",
      path: "$",
      message: "Root JSON document must be an object.",
    });
    return {
      validSyntax: true,
      validSchema: false,
      publicationReady: false,
      errors,
      warnings,
      info,
    };
  }

  const sv = (rawObj as Record<string, unknown>).schema_version;
  if (typeof sv === "string" && !SUPPORTED_SCHEMA_VERSIONS.includes(sv as "1.0" | "1.1" | "2.0")) {
    errors.push({
      level: 2,
      severity: "ERROR",
      path: "schema_version",
      message: `Unsupported schema_version "${sv}". Supported: ${SUPPORTED_SCHEMA_VERSIONS.join(", ")}.`,
    });
  }

  // LEVEL 2: Strict Zod Schema Validation (rejects unknown/unsupported fields)
  const parsedRes = cmsRecruitmentDocumentSchema.safeParse(rawObj);
  if (!parsedRes.success) {
    parsedRes.error.issues.forEach((issue) => {
      errors.push({
        level: 2,
        severity: "ERROR",
        path: issue.path.join(".") || "$",
        message: issue.message,
      });
    });
    return {
      validSyntax: true,
      validSchema: false,
      publicationReady: false,
      errors,
      warnings,
      info,
    };
  }

  const doc = parsedRes.data;

  // LEVEL 3: Business Rules
  if (doc.recruitment) {
    if (doc.recruitment.application_start > doc.recruitment.application_end) {
      errors.push({
        level: 3,
        severity: "ERROR",
        path: "recruitment.application_end",
        message: "application_end must be on or after application_start.",
      });
    }
    const startYear = Number(doc.recruitment.application_start.slice(0, 4));
    if (Math.abs(startYear - doc.recruitment.year) > 1) {
      warnings.push({
        level: 3,
        severity: "WARNING",
        path: "recruitment.year",
        message: `Recruitment year (${doc.recruitment.year}) differs from application_start year (${startYear}).`,
      });
    }
  }

  if (doc.posts) {
    doc.posts.forEach((post, idx) => {
      if (post.eligibility && post.eligibility.min_age > post.eligibility.max_age) {
        errors.push({
          level: 3,
          severity: "ERROR",
          path: `posts[${idx}].eligibility`,
          message: `min_age (${post.eligibility.min_age}) cannot exceed max_age (${post.eligibility.max_age}).`,
        });
      }
      if (post.vacancies && post.vacancies.total !== null) {
        const sum =
          (post.vacancies.ur ?? 0) +
          (post.vacancies.obc ?? 0) +
          (post.vacancies.ews ?? 0) +
          (post.vacancies.sc ?? 0) +
          (post.vacancies.st ?? 0);
        if (sum > 0 && sum !== post.vacancies.total) {
          warnings.push({
            level: 3,
            severity: "WARNING",
            path: `posts[${idx}].vacancies.total`,
            message: `Category sum (${sum}) does not match post total (${post.vacancies.total}).`,
          });
        }
      }
    });
  }

  // LEVEL 4: Data Integrity
  if (doc.posts) {
    const slugs = new Set<string>();
    doc.posts.forEach((p, idx) => {
      if (slugs.has(p.post_slug)) {
        errors.push({
          level: 4,
          severity: "ERROR",
          path: `posts[${idx}].post_slug`,
          message: `Duplicate post_slug "${p.post_slug}" within the same cycle.`,
        });
      }
      slugs.add(p.post_slug);
    });
  }

  if (mode === "CREATE" || mode === "CLONE" || mode === "CLONE_AND_IMPORT") {
    const dupCycle = existing.some(
      (r) => r.id === doc.recruitment_cycle_id || r.slug === doc.recruitment_cycle_id
    );
    if (dupCycle) {
      errors.push({
        level: 4,
        severity: "ERROR",
        path: "recruitment_cycle_id",
        message: `Recruitment cycle "${doc.recruitment_cycle_id}" already exists. Use UPDATE or PARTIAL_UPDATE mode.`,
      });
    }
  }

  // LEVEL 5: Publication Readiness
  const hasSources = (doc.official_sources?.length ?? 0) > 0;
  if (!hasSources) {
    warnings.push({
      level: 5,
      severity: "WARNING",
      path: "official_sources",
      message: "No official_sources attached; cannot publish without provenance.",
    });
  }
  if (!doc.recruitment && mode === "CREATE") {
    errors.push({
      level: 5,
      severity: "ERROR",
      path: "recruitment",
      message: "recruitment object is required in CREATE mode.",
    });
  }
  if (doc.recruitment?.verification_status !== "VERIFIED") {
    info.push({
      level: 5,
      severity: "INFO",
      path: "recruitment.verification_status",
      message: "Record is not yet VERIFIED; will remain in draft/review before public publishing.",
    });
  }

  const publicationReady =
    errors.length === 0 &&
    hasSources &&
    Boolean(doc.recruitment) &&
    doc.recruitment?.verification_status === "VERIFIED";

  return {
    validSyntax: true,
    validSchema: true,
    publicationReady,
    parsed: doc,
    errors,
    warnings,
    info,
  };
}
