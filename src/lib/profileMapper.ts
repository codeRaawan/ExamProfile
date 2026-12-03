import {
  DocumentReadinessStatus,
  EducationLevel,
  RecruitmentCategory,
  SocialCategory,
  UserDefenceProfileRecord,
  UserEducationRecord,
  UserLanguageSkillRecord,
  UserPhysicalProfileRecord,
  UserProfile,
  UserQualificationRecord,
  UserWorkExperienceRecord,
} from "@/types/examprofile";

function toDateInput(val: string | Date | null | undefined): string {
  if (!val) return "";
  if (typeof val === "string") return val.slice(0, 10);
  return val.toISOString().slice(0, 10);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapApiProfileToUserProfile(raw: Record<string, any>): UserProfile {
  return {
    id: String(raw.id ?? ""),
    fullName: String(raw.fullName ?? ""),
    displayName: raw.displayName ?? null,
    email: String(raw.email ?? ""),
    dateOfBirth: toDateInput(raw.dateOfBirth),
    category: (raw.category as SocialCategory) || "UR",
    gender: (raw.gender as UserProfile["gender"]) || "",
    state: raw.state ?? null,
    domicileState: String(raw.domicileState ?? ""),
    nationality: String(raw.nationality ?? "Indian"),
    highestQualification: (raw.highestQualification as EducationLevel) || "GRADUATE",
    degree: raw.degree ?? null,
    specialization: raw.specialization ?? null,
    university: raw.university ?? null,
    educationStatus: raw.educationStatus ?? "COMPLETED",
    passingYear: raw.passingYear ?? null,
    qualificationCompletionDate: toDateInput(raw.qualificationCompletionDate),
    additionalQualifications: Array.isArray(raw.additionalQualifications)
      ? raw.additionalQualifications
      : [],
    preferredExams: Array.isArray(raw.preferredExams)
      ? (raw.preferredExams as RecruitmentCategory[])
      : [],
    preferredStates: Array.isArray(raw.preferredStates) ? raw.preferredStates : [],
    preferredLanguage: raw.preferredLanguage ?? "English",
    timezone: raw.timezone ?? "Asia/Kolkata",
    completionPercentage: typeof raw.completionPercentage === "number" ? raw.completionPercentage : 0,
    isPwbd: Boolean(raw.isPwbd),

    fatherName: raw.fatherName ?? null,
    motherName: raw.motherName ?? null,
    mobileNumber: raw.mobileNumber ?? null,
    alternatePhone: raw.alternatePhone ?? null,
    communicationDistrict: raw.communicationDistrict ?? null,
    communicationPinCode: raw.communicationPinCode ?? null,
    permanentState: raw.permanentState ?? null,
    permanentDistrict: raw.permanentDistrict ?? null,
    permanentPinCode: raw.permanentPinCode ?? null,
    maritalStatus: raw.maritalStatus ?? null,
    domicileCertificateAvailable: Boolean(raw.domicileCertificateAvailable),
    domicileIssueYear: raw.domicileIssueYear ?? null,

    subCategory: raw.subCategory ?? null,
    isEws: Boolean(raw.isEws),
    ewsCertificateValidYear: raw.ewsCertificateValidYear ?? null,
    obcNonCreamyLayer: Boolean(raw.obcNonCreamyLayer),
    casteCertificateState: raw.casteCertificateState ?? null,
    casteCertificateIssueYear: raw.casteCertificateIssueYear ?? null,
    minorityStatus: raw.minorityStatus ?? null,
    pwbdType: raw.pwbdType ?? null,
    pwbdPercentage: raw.pwbdPercentage ?? null,
    pwbdScribeRequired: Boolean(raw.pwbdScribeRequired),
    isExServiceman: Boolean(raw.isExServiceman),
    isCentralGovtEmployee: Boolean(raw.isCentralGovtEmployee),
    isStateGovtEmployee: Boolean(raw.isStateGovtEmployee),
    govtEmployeeYears: raw.govtEmployeeYears ?? null,
    isWidowDivorcedWoman: Boolean(raw.isWidowDivorcedWoman),
    isSportsQuota: Boolean(raw.isSportsQuota),
    sportsQuotaLevel: raw.sportsQuotaLevel ?? null,

    typingEnglishWpm: raw.typingEnglishWpm ?? null,
    typingHindiWpm: raw.typingHindiWpm ?? null,
    shorthandSpeedWpm: raw.shorthandSpeedWpm ?? null,
    hasCccCertificate: Boolean(raw.hasCccCertificate),
    qualifiedExams: Array.isArray(raw.qualifiedExams) ? raw.qualifiedExams : [],

    totalExperienceMonths: typeof raw.totalExperienceMonths === "number" ? raw.totalExperienceMonths : 0,
    experienceYears:
      typeof raw.totalExperienceMonths === "number"
        ? Math.floor(raw.totalExperienceMonths / 12)
        : null,

    preferredPosts: Array.isArray(raw.preferredPosts) ? raw.preferredPosts : [],
    preferredDepartments: Array.isArray(raw.preferredDepartments) ? raw.preferredDepartments : [],
    targetExamYear: raw.targetExamYear ?? null,
    minPayLevel: raw.minPayLevel ?? null,
    willingToRelocate: raw.willingToRelocate ?? true,

    documentReadiness:
      (raw.documentReadiness as Record<string, DocumentReadinessStatus> | null) ?? {},

    educations: Array.isArray(raw.educations)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        raw.educations.map((e: any): UserEducationRecord => ({
          id: e.id,
          level: e.level,
          degreeName: e.degreeName,
          stream: e.stream ?? null,
          institution: e.institution,
          boardOrUniversity: e.boardOrUniversity ?? null,
          modeOfStudy: e.modeOfStudy ?? "REGULAR",
          status: e.status ?? "COMPLETED",
          passingYear: e.passingYear ?? null,
          completionDate: toDateInput(e.completionDate) || null,
          percentage: e.percentage ?? null,
          cgpa: e.cgpa ?? null,
          subjects: Array.isArray(e.subjects) ? e.subjects : [],
          isHighest: Boolean(e.isHighest),
        }))
      : [],

    qualifications: Array.isArray(raw.qualifications)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        raw.qualifications.map((q: any): UserQualificationRecord => ({
          id: q.id,
          type: q.type ?? "CERTIFICATION",
          title: q.title,
          issuingBody: q.issuingBody ?? null,
          streamOrTrade: q.streamOrTrade ?? null,
          status: q.status ?? "COMPLETED",
          completionDate: toDateInput(q.completionDate) || null,
          scoreOrGrade: q.scoreOrGrade ?? null,
          validityDate: toDateInput(q.validityDate) || null,
          typingLanguage: q.typingLanguage ?? null,
          typingSpeedWpm: q.typingSpeedWpm ?? null,
          computerProficiency: q.computerProficiency ?? null,
        }))
      : [],

    workExperiences: Array.isArray(raw.workExperiences)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        raw.workExperiences.map((w: any): UserWorkExperienceRecord => ({
          id: w.id,
          organizationName: w.organizationName,
          sector: w.sector ?? "PRIVATE",
          designation: w.designation,
          startDate: toDateInput(w.startDate),
          endDate: toDateInput(w.endDate) || null,
          isCurrent: Boolean(w.isCurrent),
          totalMonths: Number(w.totalMonths ?? 0),
          payLevelOrGrade: w.payLevelOrGrade ?? null,
          isRelevantGovtService: Boolean(w.isRelevantGovtService),
          description: w.description ?? null,
        }))
      : [],

    languageSkills: Array.isArray(raw.languageSkills)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        raw.languageSkills.map((l: any): UserLanguageSkillRecord => ({
          id: l.id,
          language: l.language,
          canRead: Boolean(l.canRead),
          canWrite: Boolean(l.canWrite),
          canSpeak: Boolean(l.canSpeak),
          studiedUpToClass: l.studiedUpToClass ?? null,
          isMotherTongue: Boolean(l.isMotherTongue),
        }))
      : [],

    physicalProfile: raw.physicalProfile
      ? ({
          heightCm: raw.physicalProfile.heightCm ?? null,
          weightKg: raw.physicalProfile.weightKg ?? null,
          chestUnexpandedCm: raw.physicalProfile.chestUnexpandedCm ?? null,
          chestExpandedCm: raw.physicalProfile.chestExpandedCm ?? null,
          visionLeft: raw.physicalProfile.visionLeft ?? null,
          visionRight: raw.physicalProfile.visionRight ?? null,
          colorVisionNormal: raw.physicalProfile.colorVisionNormal ?? null,
          flatFootOrKnockKneeIssue: Boolean(raw.physicalProfile.flatFootOrKnockKneeIssue),
          medicalFitnessDeclaration: Boolean(raw.physicalProfile.medicalFitnessDeclaration),
        } satisfies UserPhysicalProfileRecord)
      : null,

    defenceProfile: raw.defenceProfile
      ? ({
          serviceBranch: raw.defenceProfile.serviceBranch ?? null,
          rankAtDischarge: raw.defenceProfile.rankAtDischarge ?? null,
          serviceYears: raw.defenceProfile.serviceYears ?? null,
          dischargeDate: toDateInput(raw.defenceProfile.dischargeDate) || null,
          hasNccCertificate: Boolean(raw.defenceProfile.hasNccCertificate),
          nccCertificateGrade: raw.defenceProfile.nccCertificateGrade ?? null,
          hasNssCertificate: Boolean(raw.defenceProfile.hasNssCertificate),
        } satisfies UserDefenceProfileRecord)
      : null,

    heightCm: raw.physicalProfile?.heightCm ?? null,
  };
}
