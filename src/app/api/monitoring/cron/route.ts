import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/db/prisma";
import { isOfficialGovernmentUrl } from "@/lib/monitoringEngine";
import { generateSubscribedDeadlineReminders } from "@/lib/notifications/personalizedNotifications";

const MAX_SOURCES_PER_RUN = 10;
const STALE_LOCK_MS = 5 * 60_000;
const MAX_FETCH_ATTEMPTS = 2;

function isValidCronSecret(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function fetchWithBoundedRetry(url: string): Promise<{
  status: "OK" | "FAILED";
  httpStatus: number | null;
  errorMessage: string | null;
}> {
  let lastHttpStatus: number | null = null;
  let lastError: string | null = null;

  for (let attempt = 1; attempt <= MAX_FETCH_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        method: "GET",
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": "ExamProfile-OfficialPublicMonitor/1.0",
          Accept: "text/html,application/rss+xml,application/xml,application/json",
        },
      });
      lastHttpStatus = response.status;
      if (response.ok) {
        return { status: "OK", httpStatus: response.status, errorMessage: null };
      }
      lastError = `Official source returned HTTP ${response.status}`;
      if (response.status < 500) {
        // Do not retry 4xx client/access errors
        break;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network timeout";
    }
  }

  return { status: "FAILED", httpStatus: lastHttpStatus, errorMessage: lastError };
}

/**
 * Authenticated background monitoring runner with PostgreSQL atomic row locking
 * and 5-minute stale-lock recovery for multi-instance safety.
 */
export async function POST(req: NextRequest) {
  const expectedSecret = process.env.MONITORING_CRON_SECRET;
  if (!expectedSecret || expectedSecret.length < 16) {
    return NextResponse.json(
      { error: "Monitoring cron runner is not configured (MONITORING_CRON_SECRET missing)." },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const headerSecret = req.headers.get("x-cron-secret")?.trim() ?? null;
  const provided = bearerToken ?? headerSecret;

  if (!isValidCronSecret(provided, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized cron trigger." }, { status: 401 });
  }

  const prisma = getPrismaClient();
  const sources = await prisma.monitoredOfficialSource.findMany({
    where: { enabled: true },
    orderBy: [{ lastCheckedAt: "asc" }, { createdAt: "asc" }],
    take: MAX_SOURCES_PER_RUN,
  });

  const results: Array<{
    sourceId: string;
    status: "OK" | "FAILED" | "SKIPPED_CONCURRENT";
    httpStatus: number | null;
  }> = [];

  const staleCutoff = new Date(Date.now() - STALE_LOCK_MS);

  for (const src of sources) {
    // Atomic PostgreSQL row-level claim to prevent duplicate concurrent execution across instances
    const claim = await prisma.monitoredOfficialSource.updateMany({
      where: {
        id: src.id,
        OR: [
          { lastCheckStatus: { not: "IN_PROGRESS" } },
          { lastCheckedAt: { lt: staleCutoff } },
          { lastCheckedAt: null },
        ],
      },
      data: {
        lastCheckStatus: "IN_PROGRESS",
        lastCheckedAt: new Date(),
      },
    });

    if (claim.count === 0) {
      results.push({ sourceId: src.id, status: "SKIPPED_CONCURRENT", httpStatus: null });
      continue;
    }

    let status: "OK" | "FAILED" = "FAILED";
    let httpStatus: number | null = null;
    let errorMessage: string | null = null;

    try {
      const validation = isOfficialGovernmentUrl(src.url);
      if (!validation.valid) {
        httpStatus = 400;
        errorMessage = validation.reason ?? "Invalid official URL";
      } else {
        const fetched = await fetchWithBoundedRetry(src.url);
        status = fetched.status;
        httpStatus = fetched.httpStatus;
        errorMessage = fetched.errorMessage;
      }
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : "Unexpected monitoring error";
    } finally {
      const checkedAt = new Date();
      await prisma.$transaction([
        prisma.sourceCheckLog.create({
          data: {
            sourceId: src.id,
            sourceUrl: src.url,
            checkedAt,
            status,
            httpStatus,
            detectedEventsCount: 0,
            errorMessage,
          },
        }),
        prisma.monitoredOfficialSource.update({
          where: { id: src.id },
          data: {
            lastCheckedAt: checkedAt,
            lastCheckStatus: status,
            lastHttpStatus: httpStatus,
            lastError: errorMessage,
          },
        }),
      ]);
      results.push({ sourceId: src.id, status, httpStatus });
    }
  }

  const reminderStats = await generateSubscribedDeadlineReminders();

  return NextResponse.json({
    executedAt: new Date().toISOString(),
    checkedCount: results.length,
    reminders: reminderStats,
    results,
  });
}
