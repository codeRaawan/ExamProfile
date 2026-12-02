import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionFromCookies, revokeSessionById } from "@/lib/auth";

export async function POST() {
  const session = await getSessionFromCookies().catch(() => null);
  if (session) {
    await revokeSessionById(session.sessionId, session.id);
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
