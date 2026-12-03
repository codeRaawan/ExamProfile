import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/db/prisma";
import { isOfficialGovernmentUrl } from "@/lib/monitoringEngine";

const MAX_SOURCES_PER_RUN = 10;
const ACTIVE_MONITOR_LOCKS = new Set<string>();

function isValidCronSecret(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Authenticated background monitoring runner for external cron/scheduler triggers.
 * Requires MONITORING_CRON_SECRET via Authorization: Bearer <secret> or x-cron-secret.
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

  for (const src of sources) {
    if (ACTIVE_MONITOR_LOCKS.has(src.id)) {
      results.push({ sourceId: src.id, status: "SKIPPED_CONCURRENT", httpStatus: null });
      continue;
    }

    ACTIVE_MONITOR_LOCKS.add(src.id);
    try {
      const validation = isOfficialGovernmentUrl(src.url);
      let status: "OK" | "FAILED" = "FAILED";
      let httpStatus: number | null = null;
      let errorMessage: string | null = null;

      if (!validation.valid) {
        httpStatus = 400;
        errorMessage = validation.reason ?? "Invalid official URL";
      } else {
        try {
          const response = await fetch(src.url, {
            method: "GET",
            signal: AbortSignal.timeout(8000),
            headers: {
              "User-Agent": "ExamProfile-OfficialPublicMonitor/1.0",
              Accept: "text/html,application/rss+xml,application/xml,application/json",
            },
          });
          httpStatus = response.status;
          if (response.ok) {
            status = "OK";
          } else {
            errorMessage = `Official source returned HTTP ${response.status}`;
          }
        } catch (err) {
          errorMessage = err instanceof Error ? err.message : "Network timeout";
        }
      }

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
    } finally {
      ACTIVE_MONITOR_LOCKS.delete(src.id);
    }
  }

  return NextResponse.json({
    executedAt: new Date().toISOString(),
    checkedCount: results.length,
    results,
  });
}
