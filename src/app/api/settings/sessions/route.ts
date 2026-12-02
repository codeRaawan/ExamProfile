import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AuthError,
  clearSessionCookie,
  requireAuthenticatedUser,
  revokeAllUserSessions,
  revokeSessionById,
} from "@/lib/auth";

const revokeSchema = z.object({
  sessionId: z.string().optional(),
  all: z.boolean().optional(),
});

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuthenticatedUser();
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = revokeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid session revocation payload." }, { status: 400 });
    }

    if (parsed.data.all) {
      const revokedCount = await revokeAllUserSessions(user.id);
      await clearSessionCookie();
      return NextResponse.json({ ok: true, revokedCount, signedOut: true });
    }

    if (!parsed.data.sessionId) {
      return NextResponse.json({ error: "sessionId or all=true is required." }, { status: 400 });
    }

    await revokeSessionById(parsed.data.sessionId, user.id);
    const revokedCurrent = parsed.data.sessionId === user.sessionId;
    if (revokedCurrent) {
      await clearSessionCookie();
    }
    return NextResponse.json({ ok: true, signedOut: revokedCurrent });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to revoke session." }, { status: 500 });
  }
}
