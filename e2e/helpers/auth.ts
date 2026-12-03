import fs from "node:fs";
import path from "node:path";
import { expect, Page } from "@playwright/test";

export function readDevCreds(): Record<string, string> {
  const p = path.join(process.cwd(), ".env.local");
  const out: Record<string, string> = {};
  if (fs.existsSync(p)) {
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const idx = line.indexOf("=");
      if (idx > 0) {
        out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }
  }
  return out;
}

let cachedCandidateSessionToken: string | null = null;

export async function loginAsDevCandidate(page: Page) {
  if (!cachedCandidateSessionToken) {
    const creds = readDevCreds();
    const res = await page.request.post("/api/auth/login", {
      headers: {
        "x-forwarded-for": "10.99.0.1",
      },
      data: {
        email: creds.DEV_CANDIDATE_EMAIL,
        password: creds.DEV_CANDIDATE_PASSWORD,
      },
    });
    expect(res.ok()).toBe(true);
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === "examprofile_session");
    expect(sessionCookie?.value).toBeTruthy();
    cachedCandidateSessionToken = sessionCookie!.value;
    return;
  }

  const baseUrl = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
  const hostname = new URL(baseUrl).hostname;
  await page.context().addCookies([
    {
      name: "examprofile_session",
      value: cachedCandidateSessionToken,
      domain: hostname,
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}
