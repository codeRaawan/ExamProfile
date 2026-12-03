import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireCandidate } from "@/lib/auth";
import { getPrismaClient, withDatabaseTransaction } from "@/lib/db/prisma";
import { sanitizeTextInput } from "@/lib/security";
import { computeMasterProfileCompleteness } from "@/lib/profileCompleteness";
import { Prisma } from "@prisma/client";

const PRIVATE_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

const educationLevelSchema = z.enum([
  "TENTH",
  "TWELFTH",
  "DIPLOMA",
  "GRADUATE",
  "POST_GRADUATE",
]);

const socialCategorySchema = z.enum(["UR", "OBC", "EWS", "SC", "ST"]);

const educationRecordSchema = z.object({
  id: z.string().optional(),
  level: educationLevelSchema,
  degreeName: z.string().trim().min(1).max(160),
  stream: z.string().trim().max(160).optional().nullable(),
  institution: z.string().trim().min(1).max(200),
  boardOrUniversity: z.string().trim().max(200).optional().nullable(),
  modeOfStudy: z.enum(["REGULAR", "DISTANCE", "OPEN"]).optional().nullable(),
  status: z.enum(["COMPLETED", "PURSUING", "RESULT_AWAITED"]).default("COMPLETED"),
  passingYear: z.number().int().min(1960).max(2040).optional().nullable(),
  completionDate: z.string().optional().nullable(),
  percentage: z.number().min(0).max(100).optional().nullable(),
  cgpa: z.number().min(0).max(10).optional().nullable(),
  subjects: z.array(z.string().trim().max(80)).max(20).optional().default([]),
  isHighest: z.boolean().optional().default(false),
});

const qualificationRecordSchema = z.object({
  id: z.string().optional(),
  type: z
    .enum(["DEGREE", "DIPLOMA", "ITI", "CERTIFICATION", "EXAM_QUALIFIED", "SKILL"])
    .default("CERTIFICATION"),
  title: z.string().trim().min(1).max(160),
  issuingBody: z.string().trim().max(160).optional().nullable(),
  streamOrTrade: z.string().trim().max(160).optional().nullable(),
  status: z.enum(["COMPLETED", "PURSUING", "RESULT_AWAITED"]).default("COMPLETED"),
  completionDate: z.string().optional().nullable(),
  scoreOrGrade: z.string().trim().max(60).optional().nullable(),
  validityDate: z.string().optional().nullable(),
  typingLanguage: z.string().trim().max(40).optional().nullable(),
  typingSpeedWpm: z.number().int().min(0).max(200).optional().nullable(),
  computerProficiency: z.string().trim().max(120).optional().nullable(),
});

const workExperienceRecordSchema = z.object({
  id: z.string().optional(),
  organizationName: z.string().trim().min(1).max(200),
  sector: z
    .enum([
      "CENTRAL_GOVT",
      "STATE_GOVT",
      "PSU",
      "PRIVATE",
      "SELF_EMPLOYED",
      "TEACHING",
      "RESEARCH",
      "DEFENCE",
    ])
    .default("PRIVATE"),
  designation: z.string().trim().min(1).max(160),
  startDate: z.string().min(4),
  endDate: z.string().optional().nullable(),
  isCurrent: z.boolean().default(false),
  totalMonths: z.number().int().min(0).max(600).default(0),
  payLevelOrGrade: z.string().trim().max(80).optional().nullable(),
  isRelevantGovtService: z.boolean().default(false),
  description: z.string().trim().max(500).optional().nullable(),
});

const languageSkillRecordSchema = z.object({
  id: z.string().optional(),
  language: z.string().trim().min(1).max(60),
  canRead: z.boolean().default(true),
  canWrite: z.boolean().default(true),
  canSpeak: z.boolean().default(true),
  studiedUpToClass: z.string().trim().max(40).optional().nullable(),
  isMotherTongue: z.boolean().default(false),
});

const physicalProfileSchema = z.object({
  heightCm: z.number().min(80).max(250).optional().nullable(),
  weightKg: z.number().min(20).max(250).optional().nullable(),
  chestUnexpandedCm: z.number().min(40).max(180).optional().nullable(),
  chestExpandedCm: z.number().min(40).max(190).optional().nullable(),
  visionLeft: z.string().trim().max(40).optional().nullable(),
  visionRight: z.string().trim().max(40).optional().nullable(),
  colorVisionNormal: z.boolean().optional().nullable(),
  flatFootOrKnockKneeIssue: z.boolean().optional().default(false),
  medicalFitnessDeclaration: z.boolean().optional().default(false),
});

const defenceProfileSchema = z.object({
  serviceBranch: z.string().trim().max(80).optional().nullable(),
  rankAtDischarge: z.string().trim().max(80).optional().nullable(),
  serviceYears: z.number().int().min(0).max(50).optional().nullable(),
  dischargeDate: z.string().optional().nullable(),
  hasNccCertificate: z.boolean().optional().default(false),
  nccCertificateGrade: z.string().trim().max(10).optional().nullable(),
  hasNssCertificate: z.boolean().optional().default(false),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  displayName: z.string().trim().max(80).optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  category: socialCategorySchema.default("UR"),
  gender: z.string().trim().max(32).optional().nullable(),
  state: z.string().trim().max(80).optional().nullable(),
  domicileState: z.string().trim().max(80).optional().nullable(),
  nationality: z.string().trim().max(64).default("Indian"),
  highestQualification: educationLevelSchema.default("GRADUATE"),
  degree: z.string().trim().max(120).optional().nullable(),
  specialization: z.string().trim().max(120).optional().nullable(),
  university: z.string().trim().max(160).optional().nullable(),
  educationStatus: z.enum(["COMPLETED", "PURSUING", "RESULT_AWAITED"]).optional().nullable(),
  passingYear: z.number().int().min(1960).max(2040).optional().nullable(),
  qualificationCompletionDate: z.string().optional().nullable(),
  additionalQualifications: z.array(z.string().trim().max(120)).max(30).default([]),
  preferredExams: z.array(z.string().trim().max(64)).max(30).default([]),
  preferredStates: z.array(z.string().trim().max(80)).max(40).default([]),
  preferredLanguage: z.string().trim().max(40).default("English"),
  timezone: z.string().trim().max(64).default("Asia/Kolkata"),
  isPwbd: z.boolean().default(false),

  // Section 1: Identity & Contact
  fatherName: z.string().trim().max(120).optional().nullable(),
  motherName: z.string().trim().max(120).optional().nullable(),
  mobileNumber: z.string().trim().max(20).optional().nullable(),
  alternatePhone: z.string().trim().max(20).optional().nullable(),
  communicationDistrict: z.string().trim().max(80).optional().nullable(),
  communicationPinCode: z.string().trim().max(12).optional().nullable(),
  permanentState: z.string().trim().max(80).optional().nullable(),
  permanentDistrict: z.string().trim().max(80).optional().nullable(),
  permanentPinCode: z.string().trim().max(12).optional().nullable(),
  maritalStatus: z.string().trim().max(32).optional().nullable(),
  domicileCertificateAvailable: z.boolean().optional().default(false),
  domicileIssueYear: z.number().int().min(1960).max(2035).optional().nullable(),

  // Section 2: Reservation & Quotas
  subCategory: z.string().trim().max(80).optional().nullable(),
  isEws: z.boolean().optional().default(false),
  ewsCertificateValidYear: z.number().int().min(2000).max(2040).optional().nullable(),
  obcNonCreamyLayer: z.boolean().optional().default(false),
  casteCertificateState: z.string().trim().max(80).optional().nullable(),
  casteCertificateIssueYear: z.number().int().min(1980).max(2040).optional().nullable(),
  minorityStatus: z.string().trim().max(60).optional().nullable(),
  pwbdType: z.string().trim().max(80).optional().nullable(),
  pwbdPercentage: z.number().int().min(0).max(100).optional().nullable(),
  pwbdScribeRequired: z.boolean().optional().default(false),
  isExServiceman: z.boolean().optional().default(false),
  isCentralGovtEmployee: z.boolean().optional().default(false),
  isStateGovtEmployee: z.boolean().optional().default(false),
  govtEmployeeYears: z.number().int().min(0).max(50).optional().nullable(),
  isWidowDivorcedWoman: z.boolean().optional().default(false),
  isSportsQuota: z.boolean().optional().default(false),
  sportsQuotaLevel: z.string().trim().max(80).optional().nullable(),

  // Section 4 summary: Technical & Exam Skills
  typingEnglishWpm: z.number().int().min(0).max(200).optional().nullable(),
  typingHindiWpm: z.number().int().min(0).max(200).optional().nullable(),
  shorthandSpeedWpm: z.number().int().min(0).max(250).optional().nullable(),
  hasCccCertificate: z.boolean().optional().default(false),
  qualifiedExams: z.array(z.string().trim().max(60)).max(30).optional().default([]),

  // Section 5 summary
  totalExperienceMonths: z.number().int().min(0).max(720).optional().default(0),

  // Section 9: Preferences
  preferredPosts: z.array(z.string().trim().max(100)).max(30).optional().default([]),
  preferredDepartments: z.array(z.string().trim().max(100)).max(30).optional().default([]),
  targetExamYear: z.number().int().min(2024).max(2040).optional().nullable(),
  minPayLevel: z.number().int().min(1).max(18).optional().nullable(),
  willingToRelocate: z.boolean().optional().default(true),

  // Section 10: Document readiness
  documentReadiness: z
    .record(z.string(), z.enum(["AVAILABLE", "MISSING", "EXPIRED", "NOT_APPLICABLE"]))
    .optional()
    .nullable(),

  // Normalized child collections
  educations: z.array(educationRecordSchema).max(20).optional(),
  qualifications: z.array(qualificationRecordSchema).max(30).optional(),
  workExperiences: z.array(workExperienceRecordSchema).max(25).optional(),
  languageSkills: z.array(languageSkillRecordSchema).max(20).optional(),
  physicalProfile: physicalProfileSchema.optional().nullable(),
  defenceProfile: defenceProfileSchema.optional().nullable(),
});

function parseOptionalDate(val: string | null | undefined, label: string): Date | null {
  if (!val || val.trim() === "") return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid ${label}.`);
  }
  return d;
}

const PROFILE_INCLUDE = {
  educations: { orderBy: { passingYear: "desc" as const } },
  qualifications: { orderBy: { createdAt: "desc" as const } },
  workExperiences: { orderBy: { startDate: "desc" as const } },
  languageSkills: true,
  physicalProfile: true,
  defenceProfile: true,
};

export async function GET() {
  try {
    const user = await requireCandidate();
    const prisma = getPrismaClient();

    let profile = await prisma.userProfile.findUnique({
      where: { userId: user.id },
      include: PROFILE_INCLUDE,
    });

    if (!profile) {
      profile = await prisma.userProfile.create({
        data: {
          userId: user.id,
          email: user.email,
          fullName: user.name ?? "Candidate",
          displayName: user.name ?? "Candidate",
        },
        include: PROFILE_INCLUDE,
      });
    }

    const completion = computeMasterProfileCompleteness({
      ...profile,
      documentReadiness:
        (profile.documentReadiness as Record<string, "AVAILABLE" | "MISSING" | "EXPIRED" | "NOT_APPLICABLE"> | null) ??
        null,
      educations: profile.educations.map((e) => ({
        ...e,
        completionDate: e.completionDate ? e.completionDate.toISOString().slice(0, 10) : null,
      })),
      qualifications: profile.qualifications.map((q) => ({
        ...q,
        completionDate: q.completionDate ? q.completionDate.toISOString().slice(0, 10) : null,
        validityDate: q.validityDate ? q.validityDate.toISOString().slice(0, 10) : null,
      })),
      workExperiences: profile.workExperiences.map((w) => ({
        ...w,
        startDate: w.startDate.toISOString().slice(0, 10),
        endDate: w.endDate ? w.endDate.toISOString().slice(0, 10) : null,
      })),
      defenceProfile: profile.defenceProfile
        ? {
            ...profile.defenceProfile,
            dischargeDate: profile.defenceProfile.dischargeDate
              ? profile.defenceProfile.dischargeDate.toISOString().slice(0, 10)
              : null,
          }
        : null,
    });

    return NextResponse.json(
      {
        profile,
        completion,
        account: {
          id: user.id,
          email: user.email,
          role: user.role,
          emailVerifiedAt: user.emailVerifiedAt,
        },
      },
      { headers: PRIVATE_CACHE_HEADERS }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load candidate profile." }, { status: 500 });
  }
}

async function handleProfileSave(req: NextRequest) {
  try {
    // Ownership is strictly derived from the authenticated session userId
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
    let dob: Date | null = null;
    let qualDate: Date | null = null;
    try {
      dob = parseOptionalDate(d.dateOfBirth, "date of birth");
      qualDate = parseOptionalDate(d.qualificationCompletionDate, "qualification completion date");
    } catch (dateErr) {
      return NextResponse.json(
        { error: dateErr instanceof Error ? dateErr.message : "Invalid date." },
        { status: 400 }
      );
    }

    const computedExperienceMonths =
      d.workExperiences && d.workExperiences.length > 0
        ? d.workExperiences.reduce((sum, w) => sum + (w.totalMonths || 0), 0)
        : d.totalExperienceMonths ?? 0;

    const updated = await withDatabaseTransaction(async (tx) => {
      const scalarData = {
        fullName: sanitizeTextInput(d.fullName),
        displayName: d.displayName
          ? sanitizeTextInput(d.displayName)
          : sanitizeTextInput(d.fullName),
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
        isPwbd: d.isPwbd,

        fatherName: d.fatherName ? sanitizeTextInput(d.fatherName) : null,
        motherName: d.motherName ? sanitizeTextInput(d.motherName) : null,
        mobileNumber: d.mobileNumber ? sanitizeTextInput(d.mobileNumber) : null,
        alternatePhone: d.alternatePhone ? sanitizeTextInput(d.alternatePhone) : null,
        communicationDistrict: d.communicationDistrict
          ? sanitizeTextInput(d.communicationDistrict)
          : null,
        communicationPinCode: d.communicationPinCode
          ? sanitizeTextInput(d.communicationPinCode)
          : null,
        permanentState: d.permanentState ? sanitizeTextInput(d.permanentState) : null,
        permanentDistrict: d.permanentDistrict ? sanitizeTextInput(d.permanentDistrict) : null,
        permanentPinCode: d.permanentPinCode ? sanitizeTextInput(d.permanentPinCode) : null,
        maritalStatus: d.maritalStatus ? sanitizeTextInput(d.maritalStatus) : null,
        domicileCertificateAvailable: Boolean(d.domicileCertificateAvailable),
        domicileIssueYear: d.domicileIssueYear ?? null,

        subCategory: d.subCategory ? sanitizeTextInput(d.subCategory) : null,
        isEws: d.category === "EWS" || Boolean(d.isEws),
        ewsCertificateValidYear: d.ewsCertificateValidYear ?? null,
        obcNonCreamyLayer: Boolean(d.obcNonCreamyLayer),
        casteCertificateState: d.casteCertificateState
          ? sanitizeTextInput(d.casteCertificateState)
          : null,
        casteCertificateIssueYear: d.casteCertificateIssueYear ?? null,
        minorityStatus: d.minorityStatus ? sanitizeTextInput(d.minorityStatus) : null,
        pwbdType: d.pwbdType ? sanitizeTextInput(d.pwbdType) : null,
        pwbdPercentage: d.pwbdPercentage ?? null,
        pwbdScribeRequired: Boolean(d.pwbdScribeRequired),
        isExServiceman: Boolean(d.isExServiceman),
        isCentralGovtEmployee: Boolean(d.isCentralGovtEmployee),
        isStateGovtEmployee: Boolean(d.isStateGovtEmployee),
        govtEmployeeYears: d.govtEmployeeYears ?? null,
        isWidowDivorcedWoman: Boolean(d.isWidowDivorcedWoman),
        isSportsQuota: Boolean(d.isSportsQuota),
        sportsQuotaLevel: d.sportsQuotaLevel ? sanitizeTextInput(d.sportsQuotaLevel) : null,

        typingEnglishWpm: d.typingEnglishWpm ?? null,
        typingHindiWpm: d.typingHindiWpm ?? null,
        shorthandSpeedWpm: d.shorthandSpeedWpm ?? null,
        hasCccCertificate: Boolean(d.hasCccCertificate),
        qualifiedExams: (d.qualifiedExams ?? []).map(sanitizeTextInput),

        totalExperienceMonths: computedExperienceMonths,

        preferredPosts: (d.preferredPosts ?? []).map(sanitizeTextInput),
        preferredDepartments: (d.preferredDepartments ?? []).map(sanitizeTextInput),
        targetExamYear: d.targetExamYear ?? null,
        minPayLevel: d.minPayLevel ?? null,
        willingToRelocate: d.willingToRelocate ?? true,

        documentReadiness: d.documentReadiness
          ? (d.documentReadiness as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      };

      const profile = await tx.userProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          email: user.email,
          ...scalarData,
        },
        update: scalarData,
      });

      if (d.educations) {
        await tx.userEducation.deleteMany({ where: { userId: profile.id } });
        if (d.educations.length > 0) {
          await tx.userEducation.createMany({
            data: d.educations.map((e) => ({
              userId: profile.id,
              level: e.level,
              degreeName: sanitizeTextInput(e.degreeName),
              stream: e.stream ? sanitizeTextInput(e.stream) : null,
              institution: sanitizeTextInput(e.institution),
              boardOrUniversity: e.boardOrUniversity
                ? sanitizeTextInput(e.boardOrUniversity)
                : null,
              modeOfStudy: e.modeOfStudy ?? "REGULAR",
              status: e.status ?? "COMPLETED",
              passingYear: e.passingYear ?? null,
              completionDate: parseOptionalDate(e.completionDate, "education completion date"),
              percentage: e.percentage ?? null,
              cgpa: e.cgpa ?? null,
              subjects: (e.subjects ?? []).map(sanitizeTextInput),
              isHighest: Boolean(e.isHighest),
            })),
          });
        }
      }

      if (d.qualifications) {
        await tx.userQualification.deleteMany({ where: { userId: profile.id } });
        if (d.qualifications.length > 0) {
          await tx.userQualification.createMany({
            data: d.qualifications.map((q) => ({
              userId: profile.id,
              type: q.type,
              title: sanitizeTextInput(q.title),
              issuingBody: q.issuingBody ? sanitizeTextInput(q.issuingBody) : null,
              streamOrTrade: q.streamOrTrade ? sanitizeTextInput(q.streamOrTrade) : null,
              status: q.status,
              completionDate: parseOptionalDate(q.completionDate, "qualification completion date"),
              scoreOrGrade: q.scoreOrGrade ? sanitizeTextInput(q.scoreOrGrade) : null,
              validityDate: parseOptionalDate(q.validityDate, "qualification validity date"),
              typingLanguage: q.typingLanguage ? sanitizeTextInput(q.typingLanguage) : null,
              typingSpeedWpm: q.typingSpeedWpm ?? null,
              computerProficiency: q.computerProficiency
                ? sanitizeTextInput(q.computerProficiency)
                : null,
            })),
          });
        }
      }

      if (d.workExperiences) {
        await tx.userWorkExperience.deleteMany({ where: { userId: profile.id } });
        if (d.workExperiences.length > 0) {
          await tx.userWorkExperience.createMany({
            data: d.workExperiences.map((w) => ({
              userId: profile.id,
              organizationName: sanitizeTextInput(w.organizationName),
              sector: w.sector,
              designation: sanitizeTextInput(w.designation),
              startDate: parseOptionalDate(w.startDate, "experience start date") ?? new Date(),
              endDate: parseOptionalDate(w.endDate, "experience end date"),
              isCurrent: Boolean(w.isCurrent),
              totalMonths: w.totalMonths,
              payLevelOrGrade: w.payLevelOrGrade ? sanitizeTextInput(w.payLevelOrGrade) : null,
              isRelevantGovtService: Boolean(w.isRelevantGovtService),
              description: w.description ? sanitizeTextInput(w.description) : null,
            })),
          });
        }
      }

      if (d.languageSkills) {
        await tx.userLanguageSkill.deleteMany({ where: { userId: profile.id } });
        if (d.languageSkills.length > 0) {
          await tx.userLanguageSkill.createMany({
            data: d.languageSkills.map((l) => ({
              userId: profile.id,
              language: sanitizeTextInput(l.language),
              canRead: Boolean(l.canRead),
              canWrite: Boolean(l.canWrite),
              canSpeak: Boolean(l.canSpeak),
              studiedUpToClass: l.studiedUpToClass ? sanitizeTextInput(l.studiedUpToClass) : null,
              isMotherTongue: Boolean(l.isMotherTongue),
            })),
          });
        }
      }

      if (d.physicalProfile) {
        await tx.userPhysicalProfile.upsert({
          where: { userId: profile.id },
          create: {
            userId: profile.id,
            heightCm: d.physicalProfile.heightCm ?? null,
            weightKg: d.physicalProfile.weightKg ?? null,
            chestUnexpandedCm: d.physicalProfile.chestUnexpandedCm ?? null,
            chestExpandedCm: d.physicalProfile.chestExpandedCm ?? null,
            visionLeft: d.physicalProfile.visionLeft
              ? sanitizeTextInput(d.physicalProfile.visionLeft)
              : null,
            visionRight: d.physicalProfile.visionRight
              ? sanitizeTextInput(d.physicalProfile.visionRight)
              : null,
            colorVisionNormal: d.physicalProfile.colorVisionNormal ?? null,
            flatFootOrKnockKneeIssue: Boolean(d.physicalProfile.flatFootOrKnockKneeIssue),
            medicalFitnessDeclaration: Boolean(d.physicalProfile.medicalFitnessDeclaration),
          },
          update: {
            heightCm: d.physicalProfile.heightCm ?? null,
            weightKg: d.physicalProfile.weightKg ?? null,
            chestUnexpandedCm: d.physicalProfile.chestUnexpandedCm ?? null,
            chestExpandedCm: d.physicalProfile.chestExpandedCm ?? null,
            visionLeft: d.physicalProfile.visionLeft
              ? sanitizeTextInput(d.physicalProfile.visionLeft)
              : null,
            visionRight: d.physicalProfile.visionRight
              ? sanitizeTextInput(d.physicalProfile.visionRight)
              : null,
            colorVisionNormal: d.physicalProfile.colorVisionNormal ?? null,
            flatFootOrKnockKneeIssue: Boolean(d.physicalProfile.flatFootOrKnockKneeIssue),
            medicalFitnessDeclaration: Boolean(d.physicalProfile.medicalFitnessDeclaration),
          },
        });
      }

      if (d.defenceProfile) {
        const dischargeDt = parseOptionalDate(
          d.defenceProfile.dischargeDate,
          "defence discharge date"
        );
        await tx.userDefenceProfile.upsert({
          where: { userId: profile.id },
          create: {
            userId: profile.id,
            serviceBranch: d.defenceProfile.serviceBranch
              ? sanitizeTextInput(d.defenceProfile.serviceBranch)
              : null,
            rankAtDischarge: d.defenceProfile.rankAtDischarge
              ? sanitizeTextInput(d.defenceProfile.rankAtDischarge)
              : null,
            serviceYears: d.defenceProfile.serviceYears ?? null,
            dischargeDate: dischargeDt,
            hasNccCertificate: Boolean(d.defenceProfile.hasNccCertificate),
            nccCertificateGrade: d.defenceProfile.nccCertificateGrade
              ? sanitizeTextInput(d.defenceProfile.nccCertificateGrade)
              : null,
            hasNssCertificate: Boolean(d.defenceProfile.hasNssCertificate),
          },
          update: {
            serviceBranch: d.defenceProfile.serviceBranch
              ? sanitizeTextInput(d.defenceProfile.serviceBranch)
              : null,
            rankAtDischarge: d.defenceProfile.rankAtDischarge
              ? sanitizeTextInput(d.defenceProfile.rankAtDischarge)
              : null,
            serviceYears: d.defenceProfile.serviceYears ?? null,
            dischargeDate: dischargeDt,
            hasNccCertificate: Boolean(d.defenceProfile.hasNccCertificate),
            nccCertificateGrade: d.defenceProfile.nccCertificateGrade
              ? sanitizeTextInput(d.defenceProfile.nccCertificateGrade)
              : null,
            hasNssCertificate: Boolean(d.defenceProfile.hasNssCertificate),
          },
        });
      }

      const fullProfile = await tx.userProfile.findUniqueOrThrow({
        where: { id: profile.id },
        include: PROFILE_INCLUDE,
      });

      const completion = computeMasterProfileCompleteness({
        ...fullProfile,
        documentReadiness:
          (fullProfile.documentReadiness as Record<
            string,
            "AVAILABLE" | "MISSING" | "EXPIRED" | "NOT_APPLICABLE"
          > | null) ?? null,
        educations: fullProfile.educations.map((e) => ({
          ...e,
          completionDate: e.completionDate ? e.completionDate.toISOString().slice(0, 10) : null,
        })),
        qualifications: fullProfile.qualifications.map((q) => ({
          ...q,
          completionDate: q.completionDate ? q.completionDate.toISOString().slice(0, 10) : null,
          validityDate: q.validityDate ? q.validityDate.toISOString().slice(0, 10) : null,
        })),
        workExperiences: fullProfile.workExperiences.map((w) => ({
          ...w,
          startDate: w.startDate.toISOString().slice(0, 10),
          endDate: w.endDate ? w.endDate.toISOString().slice(0, 10) : null,
        })),
        defenceProfile: fullProfile.defenceProfile
          ? {
              ...fullProfile.defenceProfile,
              dischargeDate: fullProfile.defenceProfile.dischargeDate
                ? fullProfile.defenceProfile.dischargeDate.toISOString().slice(0, 10)
                : null,
            }
          : null,
      });

      const saved = await tx.userProfile.update({
        where: { id: profile.id },
        data: {
          completionPercentage: completion.percentage,
          sectionCompleteness: completion as unknown as Prisma.InputJsonValue,
        },
        include: PROFILE_INCLUDE,
      });

      await tx.user.update({
        where: { id: user.id },
        data: { name: sanitizeTextInput(d.fullName) },
      });

      return { profile: saved, completion };
    });

    return NextResponse.json(updated, { headers: PRIVATE_CACHE_HEADERS });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to save candidate profile." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  return handleProfileSave(req);
}

export async function PUT(req: NextRequest) {
  return handleProfileSave(req);
}
