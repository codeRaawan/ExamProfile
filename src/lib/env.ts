import { z } from "zod";

export const DEV_FALLBACK_AUTH_SECRET = "examprofile-prototype-dev-secret-change-in-prod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  NEXT_PUBLIC_PROTOTYPE_MODE: z.enum(["true", "false"]).optional(),
  AUTH_SECRET: z.string().optional(),
  RATE_LIMIT_BACKEND: z.enum(["memory", "distributed"]).default("memory"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  ADMIN_EMAIL_ALLOWLIST: z.string().optional(),
});

export interface EnvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  appUrl: string;
  rateLimitBackend: "memory" | "distributed";
}

function isLocalhostUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

/**
 * Validates environment variables without logging or leaking secret values.
 */
export function validateEnvironment(
  rawEnv: Record<string, string | undefined> = process.env
): EnvValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${issue.path.join(".") || "env"}: ${issue.message}`);
    }
  }

  const nodeEnv = rawEnv.NODE_ENV ?? "development";
  const isProd = nodeEnv === "production";
  const appUrl = rawEnv.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const rateLimitBackend = rawEnv.RATE_LIMIT_BACKEND === "distributed" ? "distributed" : "memory";

  if (isProd) {
    if (!rawEnv.DATABASE_URL) {
      errors.push("DATABASE_URL is required in production.");
    }
    if (!rawEnv.NEXT_PUBLIC_APP_URL || isLocalhostUrl(appUrl)) {
      errors.push("NEXT_PUBLIC_APP_URL must be set to a non-localhost production URL.");
    }
    if (!rawEnv.AUTH_SECRET || rawEnv.AUTH_SECRET.length < 32) {
      errors.push("AUTH_SECRET must be at least 32 characters in production.");
    }
    if (rawEnv.AUTH_SECRET === DEV_FALLBACK_AUTH_SECRET) {
      errors.push("AUTH_SECRET cannot use the development fallback value in production.");
    }
    if (rawEnv.NEXT_PUBLIC_PROTOTYPE_MODE === "true") {
      warnings.push("NEXT_PUBLIC_PROTOTYPE_MODE is 'true' in production; set to 'false' for live release.");
    }
    if (rateLimitBackend === "memory") {
      warnings.push("RATE_LIMIT_BACKEND is 'memory' (single-instance only).");
    }
  } else {
    if (!rawEnv.AUTH_SECRET) {
      warnings.push("AUTH_SECRET is unset; using development fallback in non-production.");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    appUrl: appUrl.replace(/\/+$/, ""),
    rateLimitBackend,
  };
}

/**
 * Returns the canonical base URL without trailing slash.
 */
export function getAppBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return raw.replace(/\/+$/, "");
      }
    } catch {
      // fall through
    }
  }
  return "http://localhost:3000";
}
