import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import {
  getBacklogScope,
  listManualVerificationQueue,
  ManualQueueWorkflowStatus,
  reviewManualVerification,
  submitManualVerification,
} from "@/lib/db/repositories";

const submitSchema = z.object({
  action: z.literal("submit"),
  backlogId: z.string().min(1),
  submittedValue: z.string().min(1, "Submitted value is required"),
  sourceUrl: z.string().url("Valid official source URL is required"),
  documentReference: z.string().min(2, "Official document reference is required"),
  publicationDate: z.string().optional(),
  verificationNotes: z.string().min(3, "Verification notes are required"),
});

const reviewSchema = z.object({
  action: z.enum(["approve", "reject"]),
  backlogId: z.string().min(1),
  reviewNotes: z.string().min(3, "Review notes or rejection reason are required"),
});

const actionSchema = z.discriminatedUnion("action", [submitSchema, reviewSchema]);

export async function GET(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const sp = req.nextUrl.searchParams;
    const status = (sp.get("status") as ManualQueueWorkflowStatus | "ALL" | null) ?? "ALL";
    const organizationId = sp.get("organizationId") ?? undefined;
    const recruitmentId = sp.get("recruitmentId") ?? undefined;
    const q = sp.get("q") ?? undefined;

    const allItems = await listManualVerificationQueue({
      status,
      organizationId,
      recruitmentId,
      q,
    });

    // Enforce server-side organisation/examination scoping
    const scopedItems = allItems.filter(
      (item) =>
        hasPermission(user, "RECRUITMENT_READ", {
          organizationId: item.organizationId,
          examinationId: item.examinationId,
        }) ||
        hasPermission(user, "RECRUITMENT_MANAGE", {
          organizationId: item.organizationId,
          examinationId: item.examinationId,
        }) ||
        hasPermission(user, "VERIFICATION_APPROVE", {
          organizationId: item.organizationId,
          examinationId: item.examinationId,
        })
    );

    return NextResponse.json({
      total: scopedItems.length,
      items: scopedItems,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load manual verification queue.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
        { status: 400 }
      );
    }

    const scopeInfo = await getBacklogScope(parsed.data.backlogId);
    if (!scopeInfo) {
      return NextResponse.json({ error: "Backlog item not found." }, { status: 404 });
    }

    const scope = {
      organizationId: scopeInfo.organizationId,
      examinationId: scopeInfo.examinationId,
    };

    const actor = { actorId: user.id, actorRole: user.role };

    if (parsed.data.action === "submit") {
      if (!hasPermission(user, "RECRUITMENT_MANAGE", scope)) {
        return NextResponse.json(
          { error: "Forbidden: missing RECRUITMENT_MANAGE permission for this organisation." },
          { status: 403 }
        );
      }
      const updated = await submitManualVerification(parsed.data, actor);
      return NextResponse.json({ item: updated });
    }

    if (
      !hasPermission(user, "VERIFICATION_APPROVE", scope) &&
      !hasPermission(user, "RECRUITMENT_MANAGE", scope)
    ) {
      return NextResponse.json(
        { error: "Forbidden: missing VERIFICATION_APPROVE permission for this organisation." },
        { status: 403 }
      );
    }

    const updated = await reviewManualVerification(
      {
        backlogId: parsed.data.backlogId,
        decision: parsed.data.action === "approve" ? "APPROVE" : "REJECT",
        reviewNotes: parsed.data.reviewNotes,
      },
      actor
    );
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to process manual verification action.");
  }
}
