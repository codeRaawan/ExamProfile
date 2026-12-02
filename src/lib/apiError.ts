import { NextResponse } from "next/server";
import { AuthError } from "@/lib/auth";
import { DatabaseError } from "@/lib/db/errors";

export function handleApiError(err: unknown, fallbackMessage = "Internal server error.") {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
  }
  if (err instanceof DatabaseError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.statusCode }
    );
  }
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
