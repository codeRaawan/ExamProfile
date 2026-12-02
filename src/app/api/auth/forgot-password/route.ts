import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { issuePasswordResetToken } from "@/lib/auth";
import { checkRateLimit } from "@/lib/security";

const forgotSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`auth:forgot:${ip}`, 8, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many password reset requests. Please try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email address." },
      { status: 400 }
    );
  }

  const result = await issuePasswordResetToken(parsed.data.email);

  // Never disclose whether email exists or expose raw token
  return NextResponse.json({
    ok: true,
    message:
      "If an active account matches that email address, password reset instructions have been processed.",
    deliveryMode: result.delivery.mode,
    deliveryNote: result.delivery.note,
  });
}
