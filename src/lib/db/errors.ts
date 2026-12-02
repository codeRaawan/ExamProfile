import { Prisma } from "@prisma/client";

export type DatabaseErrorCode =
  | "DB_MISSING_URL"
  | "DB_UNSAFE_TARGET"
  | "DB_CONNECTION_FAILED"
  | "DB_AUTH_FAILED"
  | "DB_NOT_FOUND"
  | "DB_UNIQUE_VIOLATION"
  | "DB_FOREIGN_KEY_VIOLATION"
  | "DB_RECORD_NOT_FOUND"
  | "DB_TRANSACTION_FAILED"
  | "DB_UNKNOWN";

export class DatabaseError extends Error {
  public readonly code: DatabaseErrorCode;
  public readonly statusCode: number;
  public readonly safeDetail: string;

  constructor(code: DatabaseErrorCode, message: string, statusCode = 500, safeDetail = "") {
    super(message);
    this.name = "DatabaseError";
    this.code = code;
    this.statusCode = statusCode;
    this.safeDetail = safeDetail;
  }
}

export function sanitizeDatabaseUrlForLogs(rawUrl: string | undefined): string {
  if (!rawUrl) return "<unset>";
  try {
    const parsed = new URL(rawUrl);
    if (parsed.password) parsed.password = "***";
    return parsed.toString();
  } catch {
    return "<invalid-url>";
  }
}

export function assertDatabaseUrlConfigured(): string {
  const url = process.env.DATABASE_URL;
  if (!url || !url.trim()) {
    throw new DatabaseError(
      "DB_MISSING_URL",
      "DATABASE_URL is not configured in the server environment.",
      500
    );
  }
  return url;
}

export function assertDevDatabaseTarget(rawUrl = process.env.DATABASE_URL): void {
  const url = assertDatabaseUrlConfigured();
  let parsed: URL;
  try {
    parsed = new URL(rawUrl ?? url);
  } catch {
    throw new DatabaseError("DB_MISSING_URL", "DATABASE_URL is not a valid URL.", 500);
  }

  const host = parsed.hostname.toLowerCase();
  const dbName = parsed.pathname.replace(/^\//, "").toLowerCase();
  const isLocalHost = host === "localhost" || host === "127.0.0.1" || host === "::1";
  const isDevDb = dbName.includes("dev") || dbName.includes("test");

  if (!isLocalHost || !isDevDb) {
    throw new DatabaseError(
      "DB_UNSAFE_TARGET",
      `Refusing to run development/seed operation against non-dev database target (${host}/${dbName}).`,
      403
    );
  }
}

export function mapPrismaError(error: unknown): DatabaseError {
  if (error instanceof DatabaseError) return error;

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P1000":
        return new DatabaseError("DB_AUTH_FAILED", "Database authentication failed.", 500);
      case "P1001":
      case "P1002":
        return new DatabaseError("DB_CONNECTION_FAILED", "Unable to reach PostgreSQL server.", 503);
      case "P1003":
        return new DatabaseError("DB_NOT_FOUND", "Target PostgreSQL database does not exist.", 500);
      case "P2002":
        return new DatabaseError(
          "DB_UNIQUE_VIOLATION",
          "A record with the same unique identifier already exists.",
          409,
          Array.isArray(error.meta?.target) ? error.meta.target.join(", ") : ""
        );
      case "P2003":
        return new DatabaseError(
          "DB_FOREIGN_KEY_VIOLATION",
          "Referenced parent record does not exist or cannot be removed while dependent records exist.",
          409
        );
      case "P2025":
        return new DatabaseError("DB_RECORD_NOT_FOUND", "Requested record was not found.", 404);
      case "P2034":
        return new DatabaseError(
          "DB_TRANSACTION_FAILED",
          "Database transaction failed due to a write conflict; please retry.",
          409
        );
      default:
        return new DatabaseError("DB_UNKNOWN", "A database operation error occurred.", 500, error.code);
    }
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return new DatabaseError("DB_CONNECTION_FAILED", "Failed to initialize database connection.", 503);
  }

  const msg = error instanceof Error ? error.message.split("\n").slice(-2).join(" ") : "";
  return new DatabaseError("DB_UNKNOWN", "Unexpected database failure.", 500, msg);
}
