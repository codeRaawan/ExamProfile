import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionFromCookies,
  revokeSessionById,
  writeAuthAuditLog,
} from "@/lib/auth";

export async function POST() {
  const session = await getSessionFromCookies().catch(() => null);
  if (session) {
    await revokeSessionById(session.sessionId, session.id);
    await writeAuthAuditLog({
      actorId: session.id,
      actorRole: session.role,
      action: "LOGOUT",
      entityId: session.id,
      detail: "User signed out and active session was revoked.",
    });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
