// @vitest-environment node
import "dotenv/config";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrismaClient } from "../lib/db/prisma";
import { POST as cronPost } from "../app/api/monitoring/cron/route";

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const LOCKED_SRC_ID = `b11-locked-${SUFFIX}`;
const STALE_SRC_ID = `b11-stale-${SUFFIX}`;

const prisma = getPrismaClient();

describe("Batch 11 — Monitoring Atomic DB Lock & Stale Lock Recovery", () => {
  beforeAll(async () => {
    await prisma.monitoredOfficialSource.createMany({
      data: [
        {
          id: LOCKED_SRC_ID,
          organizationId: "org-ssc",
          recruitmentId: "rec-ssc-cgl-2026",
          label: "Batch 11 Locked Source",
          url: "https://ssc.gov.in",
          sourceKind: "OFFICIAL_PORTAL",
          enabled: true,
          lastCheckStatus: "IN_PROGRESS",
          lastCheckedAt: new Date(),
        },
        {
          id: STALE_SRC_ID,
          organizationId: "org-ssc",
          recruitmentId: "rec-ssc-cgl-2026",
          label: "Batch 11 Stale Source",
          url: "https://example.com/not-official-gov",
          sourceKind: "OFFICIAL_PORTAL",
          enabled: true,
          lastCheckStatus: "IN_PROGRESS",
          lastCheckedAt: new Date(Date.now() - 10 * 60_000),
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.sourceCheckLog.deleteMany({
      where: { sourceId: { in: [LOCKED_SRC_ID, STALE_SRC_ID] } },
    });
    await prisma.monitoredOfficialSource.deleteMany({
      where: { id: { in: [LOCKED_SRC_ID, STALE_SRC_ID] } },
    });
    await prisma.$disconnect();
  });

  it("skips active IN_PROGRESS locks, recovers stale locks, and records SourceCheckLog", async () => {
    const prevSecret = process.env.MONITORING_CRON_SECRET;
    try {
      process.env.MONITORING_CRON_SECRET = "batch11-cron-secret-1234567890";
      const req = new NextRequest("http://localhost:3000/api/monitoring/cron", {
        method: "POST",
        headers: { authorization: "Bearer batch11-cron-secret-1234567890" },
      });
      const res = await cronPost(req);
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        results: Array<{ sourceId: string; status: string }>;
      };

      const lockedResult = body.results.find((r) => r.sourceId === LOCKED_SRC_ID);
      expect(lockedResult?.status).toBe("SKIPPED_CONCURRENT");

      const staleResult = body.results.find((r) => r.sourceId === STALE_SRC_ID);
      expect(staleResult).toBeDefined();
      expect(staleResult?.status).toBe("FAILED"); // example.com rejected by isOfficialGovernmentUrl

      const logs = await prisma.sourceCheckLog.findMany({
        where: { sourceId: STALE_SRC_ID },
      });
      expect(logs.length).toBe(1);
      expect(logs[0].status).toBe("FAILED");
    } finally {
      if (prevSecret !== undefined) process.env.MONITORING_CRON_SECRET = prevSecret;
      else delete process.env.MONITORING_CRON_SECRET;
    }
  });
});
