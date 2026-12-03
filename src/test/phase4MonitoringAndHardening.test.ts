// @vitest-environment node
import "dotenv/config";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as cronPost } from "../app/api/monitoring/cron/route";

describe("Phase 4 — Authenticated Monitoring Cron Runner", () => {
  it("fails closed with 503 when MONITORING_CRON_SECRET is missing", async () => {
    const prev = process.env.MONITORING_CRON_SECRET;
    try {
      delete process.env.MONITORING_CRON_SECRET;
      const req = new NextRequest("http://localhost:3000/api/monitoring/cron", {
        method: "POST",
      });
      const res = await cronPost(req);
      expect(res.status).toBe(503);
    } finally {
      if (prev !== undefined) process.env.MONITORING_CRON_SECRET = prev;
    }
  });

  it("rejects unauthorized triggers with 401 and executes cleanly when secret matches", async () => {
    const prev = process.env.MONITORING_CRON_SECRET;
    try {
      process.env.MONITORING_CRON_SECRET = "test-cron-secret-at-least-16-chars";
      const badReq = new NextRequest("http://localhost:3000/api/monitoring/cron", {
        method: "POST",
        headers: { authorization: "Bearer wrong-secret" },
      });
      expect((await cronPost(badReq)).status).toBe(401);

      const goodReq = new NextRequest("http://localhost:3000/api/monitoring/cron", {
        method: "POST",
        headers: { "x-cron-secret": "test-cron-secret-at-least-16-chars" },
      });
      const okRes = await cronPost(goodReq);
      expect(okRes.status).toBe(200);
      const data = await okRes.json();
      expect(typeof data.checkedCount).toBe("number");
    } finally {
      if (prev !== undefined) process.env.MONITORING_CRON_SECRET = prev;
      else delete process.env.MONITORING_CRON_SECRET;
    }
  });
});
