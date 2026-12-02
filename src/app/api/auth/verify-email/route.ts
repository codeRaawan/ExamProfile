import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AuthError,
  consumeEmailVerificationToken,
  issueEmailVerificationToken,
  requireAuthenticatedUser,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/security";

const verifySchema = z.object({
  token: z.string().trim().min(10, "Verification token is required."),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid verification token." },
      { status: 400 }
    );
  }

  const outcome = await consumeEmailVerificationToken(parsed.data.token);
  if (!outcome.ok) {
    if (outcome.reason === "ALREADY_VERIFIED") {
      return NextResponse.json({
        ok: true,
        alreadyVerified: true,
        message: "This email address is already verified.",
      });
    }
    const message =
      outcome.reason === "EXPIRED"
        ? "This verification link has expired. Please request a new verification email."
        : outcome.reason === "ALREADY_USED"
          ? "This verification link has already been used."
          : "Invalid verification token.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    email: outcome.email,
    message: "Email verified successfully.",
  });
}

export async function PUT() {
  try {
    const user = await requireAuthenticatedUser();
    const rl = checkRateLimit(`auth:resend-verify:${user.id}`, 3, 15 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Please wait before requesting another verification email." },
        { status: 429 }
      );
    }

    if (user.emailVerifiedAt) {
      return NextResponse.json({
        ok: true,
        alreadyVerified: true,
        message: "Your email address is already verified.",
      });
    }

    const result = await issueEmailVerificationToken(user.id, user.email);
    return NextResponse.json({
      ok: true,
      deliveryMode: result.delivery.mode,
      deliveryNote: result.delivery.note,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to resend verification email." }, { status: 500 });
  }
}
