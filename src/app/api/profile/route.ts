import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireCandidate } from "@/lib/auth";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { sanitizeTextInput } from "@/lib/security";

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  displayName: z.string().trim().min(2).max(80).optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  category: z.enum(["UR", "OBC", "EWS", "SC", "ST"]).default("UR"),
  gender: z.string().trim().max(30).optional().nullable(),
  state: z.string().trim().max(60).optional().nullable(),
  domicileState: z.string().trim().max(60).optional().nullable(),
  nationality: z.string().trim().min(2).max(40).default("Indian"),
  highestQualification: z
    .enum(["TENTH", "TWELFTH", "DIPLOMA", "GRADUATE", "POST_GRADUATE", "PHD"])
    .default("GRADUATE"),
  degree: z.string().trim().max(120).optional().nullable(),
  specialization: z.string().trim().max(120).optional().nullable(),
  university: z.string().trim().max(160).optional().nullable(),
  educationStatus: z.enum(["COMPLETED", "APPEARING", "PURSUING"]).optional().nullable(),
  passingYear: z.number().int().min(1970).max(2035).optional().nullable(),
  qualificationCompletionDate: z.string().optional().nullable(),
  additionalQualifications: z.array(z.string().trim().max(120)).max(15).default([]),
  preferredExams: z.array(z.string().trim().max(40)).max(20).default([]),
  preferredStates: z.array(z.string().trim().max(60)).max(20).default([]),
  preferredLanguage: z.string().trim().max(40).default("English"),
  timezone: z.string().trim().max(60).default("Asia/Kolkata"),
  isPwbd: z.boolean().default(false),
});

function computeProfileCompletion(profile: {
  fullName: string;
  dateOfBirth: Date | null;
  category: string;
  domicileState: string | null;
  highestQualification: string;
  degree: string | null;
  university: string | null;
  qualificationCompletionDate: Date | null;
  preferredExams: string[];
}) {
  const checks: Array<{ key: string; label: string; done: boolean }> = [
    { key: "fullName", label: "Full name", done: Boolean(profile.fullName?.trim()) },
    { key: "dateOfBirth", label: "Date of birth", done: Boolean(profile.dateOfBirth) },
    { key: "category", label: "Social category", done: Boolean(profile.category) },
    { key: "domicileState", label: "Domicile state", done: Boolean(profile.domicileState?.trim()) },
    { key: "highestQualification", label: "Highest qualification", done: Boolean(profile.highestQualification) },
    { key: "degree", label: "Degree / stream", done: Boolean(profile.degree?.trim()) },
    { key: "university", label: "University / institution", done: Boolean(profile.university?.trim()) },
    {
      key: "qualificationCompletionDate",
      label: "Qualification completion date",
      done: Boolean(profile.qualificationCompletionDate),
    },
    { key: "preferredExams", label: "Preferred exam categories", done: profile.preferredExams.length > 0 },
  ];

  const completed = checks.filter((c) => c.done).length;
  const percentage = Math.round((completed / checks.length) * 100);
  const missingFields = checks.filter((c) => !c.done).map((c) => c.label);
  return { percentage, missingFields };
}

export async function GET() {
  try {
    // Derive identity strictly from server-side session
    const user = await requireCandidate();
    const prisma = getPrismaClient();

    let profile = await prisma.userProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      profile = await prisma.userProfile.create({
        data: {
          userId: user.id,
          fullName: user.name || "Candidate",
          displayName: user.name || "Candidate",
          email: user.email,
          completionPercentage: 11,
        },
      });
    }

    const completion = computeProfileCompletion(profile);
    return NextResponse.json({
      profile,
      completion,
      account: {
        id: user.id,
        email: user.email,
        role: user.role,
        emailVerifiedAt: user.emailVerifiedAt,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load candidate profile." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    // Never accept userId from client payload
    const user = await requireCandidate();
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile fields." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const dob = d.dateOfBirth ? new Date(d.dateOfBirth) : null;
    const qualDate = d.qualificationCompletionDate ? new Date(d.qualificationCompletionDate) : null;

    if (dob && Number.isNaN(dob.getTime())) {
      return NextResponse.json({ error: "Invalid date of birth." }, { status: 400 });
    }
    if (qualDate && Number.isNaN(qualDate.getTime())) {
      return NextResponse.json({ error: "Invalid qualification completion date." }, { status: 400 });
    }

    const completion = computeProfileCompletion({
      fullName: d.fullName,
      dateOfBirth: dob,
      category: d.category,
      domicileState: d.domicileState ?? null,
      highestQualification: d.highestQualification,
      degree: d.degree ?? null,
      university: d.university ?? null,
      qualificationCompletionDate: qualDate,
      preferredExams: d.preferredExams,
    });

    const updated = await withDatabaseTransaction(async (tx) => {
      const profile = await tx.userProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          email: user.email,
          fullName: sanitizeTextInput(d.fullName),
          displayName: d.displayName ? sanitizeTextInput(d.displayName) : sanitizeTextInput(d.fullName),
          dateOfBirth: dob,
          category: d.category,
          gender: d.gender ? sanitizeTextInput(d.gender) : null,
          state: d.state ? sanitizeTextInput(d.state) : null,
          domicileState: d.domicileState ? sanitizeTextInput(d.domicileState) : null,
          nationality: sanitizeTextInput(d.nationality),
          highestQualification: d.highestQualification,
          degree: d.degree ? sanitizeTextInput(d.degree) : null,
          specialization: d.specialization ? sanitizeTextInput(d.specialization) : null,
          university: d.university ? sanitizeTextInput(d.university) : null,
          educationStatus: d.educationStatus ?? null,
          passingYear: d.passingYear ?? null,
          qualificationCompletionDate: qualDate,
          additionalQualifications: d.additionalQualifications.map(sanitizeTextInput),
          preferredExams: d.preferredExams,
          preferredStates: d.preferredStates,
          preferredLanguage: sanitizeTextInput(d.preferredLanguage),
          timezone: sanitizeTextInput(d.timezone),
          completionPercentage: completion.percentage,
          isPwbd: d.isPwbd,
        },
        update: {
          fullName: sanitizeTextInput(d.fullName),
          displayName: d.displayName ? sanitizeTextInput(d.displayName) : sanitizeTextInput(d.fullName),
          dateOfBirth: dob,
          category: d.category,
          gender: d.gender ? sanitizeTextInput(d.gender) : null,
          state: d.state ? sanitizeTextInput(d.state) : null,
          domicileState: d.domicileState ? sanitizeTextInput(d.domicileState) : null,
          nationality: sanitizeTextInput(d.nationality),
          highestQualification: d.highestQualification,
          degree: d.degree ? sanitizeTextInput(d.degree) : null,
          specialization: d.specialization ? sanitizeTextInput(d.specialization) : null,
          university: d.university ? sanitizeTextInput(d.university) : null,
          educationStatus: d.educationStatus ?? null,
          passingYear: d.passingYear ?? null,
          qualificationCompletionDate: qualDate,
          additionalQualifications: d.additionalQualifications.map(sanitizeTextInput),
          preferredExams: d.preferredExams,
          preferredStates: d.preferredStates,
          preferredLanguage: sanitizeTextInput(d.preferredLanguage),
          timezone: sanitizeTextInput(d.timezone),
          completionPercentage: completion.percentage,
          isPwbd: d.isPwbd,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { name: sanitizeTextInput(d.fullName) },
      });

      return profile;
    });

    return NextResponse.json({ profile: updated, completion });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to save candidate profile." }, { status: 500 });
  }
}
