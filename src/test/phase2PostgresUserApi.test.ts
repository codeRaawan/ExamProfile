// @vitest-environment node
import "dotenv/config";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getPrismaClient } from "../lib/db/prisma";
import { signSessionToken } from "../lib/security";
import { hashPassword } from "../lib/auth/password";
import { GET as getApps, POST as postApp } from "../app/api/v1/me/applications/route";
import {
  DELETE as deleteWatchlist,
  GET as getWatchlist,
  POST as postWatchlist,
} from "../app/api/v1/me/watchlist/route";
import { GET as getConfs, POST as postConf } from "../app/api/v1/me/confirmations/route";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

const SUFFIX = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const USER_A_ID = `p2-user-a-${SUFFIX}`;
const USER_B_ID = `p2-user-b-${SUFFIX}`;
const TARGET_REC_ID = "rec-ssc-cgl-2026";

const prisma = getPrismaClient();

describe("Phase 2 — PostgreSQL User Data Persistence & Ownership Isolation", () => {
  let tokenA = "";
  let tokenB = "";

  beforeAll(async () => {
    const pw = await hashPassword("Phase2TestPass!2026");
    await prisma.user.createMany({
      data: [
        {
          id: USER_A_ID,
          name: "Phase 2 User A",
          email: `p2-a-${SUFFIX}@examprofile.test`,
          passwordHash: pw,
          role: "CANDIDATE",
          accountStatus: "ACTIVE",
        },
        {
          id: USER_B_ID,
          name: "Phase 2 User B",
          email: `p2-b-${SUFFIX}@examprofile.test`,
          passwordHash: pw,
          role: "CANDIDATE",
          accountStatus: "ACTIVE",
        },
      ],
    });
    tokenA = signSessionToken({ userId: USER_A_ID, role: "CANDIDATE", exp: Date.now() + 300_000 });
    tokenB = signSessionToken({ userId: USER_B_ID, role: "CANDIDATE", exp: Date.now() + 300_000 });
  });

  afterAll(async () => {
    await prisma.studentConfirmationResponse.deleteMany({
      where: { userId: { in: [USER_A_ID, USER_B_ID] } },
    });
    await prisma.userApplication.deleteMany({
      where: { userId: { in: [USER_A_ID, USER_B_ID] } },
    });
    await prisma.bookmark.deleteMany({
      where: { userId: { in: [USER_A_ID, USER_B_ID] } },
    });
    await prisma.userProfile.deleteMany({
      where: { id: { in: [USER_A_ID, USER_B_ID] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [USER_A_ID, USER_B_ID] } },
    });
    await prisma.$disconnect();
  });

  it("persists applications, watchlist, and confirmations in PostgreSQL with strict user ownership", async () => {
    // 1. POST application for User A
    const postAppReq = new NextRequest("http://localhost:3000/api/v1/me/applications", {
      method: "POST",
      headers: {
        authorization: `Bearer ${tokenA}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        recruitmentId: TARGET_REC_ID,
        status: "APPLIED",
        notes: "Submitted form",
      }),
    });
    const postAppRes = await postApp(postAppReq);
    expect(postAppRes.status).toBe(201);

    // User A sees 1 application; User B sees 0
    const getARes = await getApps(
      new NextRequest("http://localhost:3000/api/v1/me/applications", {
        headers: { authorization: `Bearer ${tokenA}` },
      })
    );
    const getAData = await getARes.json();
    expect(getAData.count).toBe(1);
    expect(getAData.data[0].status).toBe("APPLIED");

    const getBRes = await getApps(
      new NextRequest("http://localhost:3000/api/v1/me/applications", {
        headers: { authorization: `Bearer ${tokenB}` },
      })
    );
    const getBData = await getBRes.json();
    expect(getBData.count).toBe(0);

    // 2. Watchlist POST, GET, DELETE with cross-user isolation
    const watchRes = await postWatchlist(
      new NextRequest("http://localhost:3000/api/v1/me/watchlist", {
        method: "POST",
        headers: { authorization: `Bearer ${tokenA}`, "content-type": "application/json" },
        body: JSON.stringify({ recruitmentId: TARGET_REC_ID }),
      })
    );
    expect(watchRes.status).toBe(201);

    // User B cannot delete User A's bookmark
    const delBRes = await deleteWatchlist(
      new NextRequest(
        `http://localhost:3000/api/v1/me/watchlist?recruitmentId=${TARGET_REC_ID}`,
        { method: "DELETE", headers: { authorization: `Bearer ${tokenB}` } }
      )
    );
    expect((await delBRes.json()).deletedCount).toBe(0);

    const watchARes = await getWatchlist(
      new NextRequest("http://localhost:3000/api/v1/me/watchlist", {
        headers: { authorization: `Bearer ${tokenA}` },
      })
    );
    expect((await watchARes.json()).data.length).toBe(1);

    // 3. Confirmations POST & GET persisted in StudentConfirmationResponse
    const confRes = await postConf(
      new NextRequest("http://localhost:3000/api/v1/me/confirmations", {
        method: "POST",
        headers: { authorization: `Bearer ${tokenA}`, "content-type": "application/json" },
        body: JSON.stringify({
          recruitmentId: TARGET_REC_ID,
          eventId: "evt-admit-card",
          response: "DOWNLOADED",
        }),
      })
    );
    expect(confRes.status).toBe(201);

    const confGetA = await getConfs(
      new NextRequest("http://localhost:3000/api/v1/me/confirmations", {
        headers: { authorization: `Bearer ${tokenA}` },
      })
    );
    expect((await confGetA.json()).count).toBe(1);
  });
});
