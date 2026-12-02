import { NextRequest, NextResponse } from "next/server";
import { Prisma, RecruitmentStatus } from "@prisma/client";
import { z } from "zod";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/apiError";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { slugSchema } from "@/lib/validators/organisationExamination";

const createRecruitmentSchema = z.object({
  examinationId: z.string().min(1, "Examination is required."),
  title: z.string().trim().min(3).max(200),
  slug: slugSchema,
  year: z.number().int().min(2000).max(2050),
  advtNumber: z.string().trim().min(1).max(80),
  department: z.string().trim().min(2).max(160).default("Government Department"),
  state: z.string().trim().min(2).max(80).default("All India"),
  status: z.enum(["UPCOMING", "ACTIVE", "CLOSED", "RESULT_ANNOUNCED", "ARCHIVED"]).default("UPCOMING"),
  totalVacancies: z.number().int().min(0).default(0),
  payLevel: z.string().trim().max(80).default("Level 7"),
  basicPay: z.number().int().min(0).default(44900),
  estimatedGross: z.number().int().min(0).default(75000),
  estimatedInHand: z.number().int().min(0).default(65000),
  applicationFeeGen: z.number().int().min(0).default(100),
  applicationFeeRes: z.number().int().min(0).default(0),
  notificationDate: z.string().default(() => new Date().toISOString().slice(0, 10)),
  applicationStart: z.string().default(() => new Date().toISOString().slice(0, 10)),
  applicationEnd: z.string().default(() => new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10)),
  examDateText: z.string().trim().max(120).default("To Be Announced"),
  summary: z.string().trim().min(10).max(2000),
});

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const prisma = getPrismaClient();
    const sp = req.nextUrl.searchParams;
    const q = sp.get("search")?.trim();
    const organizationId = sp.get("organizationId") ?? undefined;
    const examinationId = sp.get("examinationId") ?? undefined;
    const yearRaw = sp.get("year");
    const year = yearRaw ? Number(yearRaw) : undefined;
    const status = sp.get("status") as RecruitmentStatus | null;

    const where: Prisma.RecruitmentWhereInput = {
      ...(examinationId ? { examinationId } : {}),
      ...(organizationId ? { examination: { organizationId } } : {}),
      ...(year && !Number.isNaN(year) ? { year } : {}),
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
              { advtNumber: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const items = await prisma.recruitment.findMany({
      where,
      orderBy: [{ year: "desc" }, { updatedAt: "desc" }],
      include: {
        examination: {
          include: {
            organization: { select: { id: true, name: true, shortName: true, slug: true } },
          },
        },
        profileConfig: {
          select: {
            id: true,
            workflowStatus: true,
            publishedVersionId: true,
            updatedAt: true,
          },
        },
      },
    });

    return NextResponse.json({ count: items.length, items });
  } catch (err) {
    return handleApiError(err, "Failed to list recruitments.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await req.json();
    const parsed = createRecruitmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid recruitment details." },
        { status: 400 }
      );
    }

    const prisma = getPrismaClient();
    const exam = await prisma.examination.findUnique({
      where: { id: parsed.data.examinationId },
      include: { organization: true },
    });
    if (!exam || exam.isArchived) {
      return NextResponse.json(
        { error: "Parent examination not found or is archived." },
        { status: 400 }
      );
    }

    const scope = { organizationId: exam.organizationId, examinationId: exam.id };
    if (!hasPermission(user, "RECRUITMENT_MANAGE", scope)) {
      return NextResponse.json(
        { error: "Forbidden: RECRUITMENT_MANAGE required for this organisation." },
        { status: 403 }
      );
    }

    const created = await withDatabaseTransaction(async (tx) => {
      const rec = await tx.recruitment.create({
        data: {
          slug: parsed.data.slug,
          title: parsed.data.title,
          year: parsed.data.year,
          advtNumber: parsed.data.advtNumber,
          examinationId: exam.id,
          department: parsed.data.department,
          state: parsed.data.state,
          status: parsed.data.status,
          totalVacancies: parsed.data.totalVacancies,
          payLevel: parsed.data.payLevel,
          basicPay: parsed.data.basicPay,
          estimatedGross: parsed.data.estimatedGross,
          estimatedInHand: parsed.data.estimatedInHand,
          applicationFeeGen: parsed.data.applicationFeeGen,
          applicationFeeRes: parsed.data.applicationFeeRes,
          notificationDate: new Date(parsed.data.notificationDate),
          applicationStart: new Date(parsed.data.applicationStart),
          applicationEnd: new Date(parsed.data.applicationEnd),
          examDateText: parsed.data.examDateText,
          summary: parsed.data.summary,
          isDemoData: false,
          verificationStatus: "UNVERIFIED",
        },
        include: {
          examination: { include: { organization: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorRole: user.role,
          action: "RECRUITMENT_CREATED",
          entityType: "Recruitment",
          entityId: rec.id,
          detail: `Created recruitment cycle "${rec.title}" (${rec.slug}) under ${exam.shortName}.`,
        },
      });
      return rec;
    });

    return NextResponse.json({ recruitment: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create recruitment cycle.");
  }
}
