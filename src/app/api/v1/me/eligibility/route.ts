import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/db/prisma";
import { listPublicRecruitments } from "@/lib/db/repositories";
import { evaluateEligibility } from "@/lib/eligibilityEngine";
import { requireApiUser, withRateLimit } from "@/lib/apiHelpers";
import { UserProfile } from "@/types/examprofile";

export async function GET(req: NextRequest) {
  const limited = withRateLimit(req);
  if (limited) return limited;
  const auth = await requireApiUser(req);
  if (auth instanceof NextResponse) return auth;

  const prisma = getPrismaClient();
  const dbProfile = await prisma.userProfile.findUnique({
    where: { userId: auth.userId },
  });

  if (!dbProfile) {
    return NextResponse.json({
      apiVersion: "v1",
      userId: auth.userId,
      count: 0,
      data: [],
      message: "Candidate profile not yet configured.",
    });
  }

  const profile: UserProfile = {
    id: dbProfile.id,
    fullName: dbProfile.fullName,
    email: dbProfile.email,
    dateOfBirth: dbProfile.dateOfBirth ? dbProfile.dateOfBirth.toISOString().slice(0, 10) : "1998-01-01",
    category: dbProfile.category as UserProfile["category"],
    gender: (dbProfile.gender as UserProfile["gender"]) ?? "Male",
    highestQualification: dbProfile.highestQualification as UserProfile["highestQualification"],
    qualificationCompletionDate: dbProfile.qualificationCompletionDate
      ? dbProfile.qualificationCompletionDate.toISOString().slice(0, 10)
      : "",
    additionalQualifications: dbProfile.additionalQualifications,
    domicileState: dbProfile.domicileState ?? dbProfile.state ?? "All India",
    nationality: dbProfile.nationality,
    isPwbd: dbProfile.isPwbd,
    preferredExams: dbProfile.preferredExams as UserProfile["preferredExams"],
    preferredStates: dbProfile.preferredStates,
  };

  const recruitments = await listPublicRecruitments();
  const results = recruitments.map((rec) => evaluateEligibility(profile, rec));
  return NextResponse.json({
    apiVersion: "v1",
    userId: auth.userId,
    count: results.length,
    data: results,
  });
}
