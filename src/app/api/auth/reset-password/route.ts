import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookie, consumePasswordResetToken, passwordPolicySchema } from "@/lib/auth";
import { checkRateLimit } from "@/lib/security";

const resetSchema = z
  .object({
    token: z.string().trim().min(10, "Reset token is required."),
    password: passwordPolicySchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`auth:reset:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reset attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid reset request." },
      { status: 400 }
    );
  }

  const outcome = await consumePasswordResetToken(parsed.data.token, parsed.data.password);
  if (!outcome.ok) {
    const message =
      outcome.reason === "EXPIRED"
        ? "This reset link has expired. Please request a new one."
        : outcome.reason === "ALREADY_USED"
          ? "This reset link has already been used."
          : "Invalid password reset link.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  await clearSessionCookie();
  return NextResponse.json({
    ok: true,
    message: "Your password has been updated and active sessions have been signed out.",
  });
}
