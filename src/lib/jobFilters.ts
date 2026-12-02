import {
  EducationLevel,
  Examination,
  Organization,
  Recruitment,
  RecruitmentCategory,
  RecruitmentStatus,
  UserProfile,
} from "@/types/examprofile";

export interface JobFilterState {
  search: string;
  categories: RecruitmentCategory[];
  organizationId: string;
  examinationId: string;
  state: string;
  qualification: EducationLevel | "ALL";
  status: RecruitmentStatus | "ALL";
  department: string;
  payLevel: string;
  maxAgeLimit: number | null;
  deadlineWindowDays: number | null;
  sortBy: "DEADLINE_ASC" | "VACANCIES_DESC" | "SALARY_DESC" | "LATEST";
}

export const DEFAULT_JOB_FILTERS: JobFilterState = {
  search: "",
  categories: [],
  organizationId: "ALL",
  examinationId: "ALL",
  state: "ALL",
  qualification: "ALL",
  status: "ALL",
  department: "ALL",
  payLevel: "ALL",
  maxAgeLimit: null,
  deadlineWindowDays: null,
  sortBy: "DEADLINE_ASC",
};

const EDU_ORDER: Record<EducationLevel, number> = {
  TENTH: 1,
  TWELFTH: 2,
  DIPLOMA: 3,
  GRADUATE: 4,
  POST_GRADUATE: 5,
  PHD: 6,
};

export function filterAndSortRecruitments(
  recruitments: Recruitment[],
  filters: JobFilterState,
  organizations: Organization[],
  examinations: Examination[],
  referenceNowIso = "2026-12-02"
): Recruitment[] {
  const orgMap = new Map(organizations.map((o) => [o.id, o]));
  const examMap = new Map(examinations.map((e) => [e.id, e]));
  const query = filters.search.trim().toLowerCase();
  const nowMs = new Date(referenceNowIso).getTime();

  const filtered = recruitments.filter((rec) => {
    if (rec.status === "ARCHIVED" && filters.status !== "ARCHIVED") return false;

    if (query) {
      const org = orgMap.get(rec.organizationId);
      const exam = examMap.get(rec.examinationId);
      const haystack = [
        rec.title,
        rec.advtNumber,
        rec.department,
        rec.state,
        org?.name ?? "",
        org?.shortName ?? "",
        exam?.name ?? "",
        exam?.shortName ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.categories.length > 0 && !filters.categories.includes(rec.category)) {
      return false;
    }

    if (filters.organizationId !== "ALL" && rec.organizationId !== filters.organizationId) {
      return false;
    }

    if (filters.examinationId !== "ALL" && rec.examinationId !== filters.examinationId) {
      return false;
    }

    if (filters.state !== "ALL" && rec.state !== filters.state) {
      return false;
    }

    if (filters.status !== "ALL" && rec.status !== filters.status) {
      return false;
    }

    if (filters.department !== "ALL" && !rec.department.toLowerCase().includes(filters.department.toLowerCase())) {
      return false;
    }

    if (filters.payLevel !== "ALL" && !rec.payLevel.toLowerCase().includes(filters.payLevel.toLowerCase())) {
      return false;
    }

    const primaryRule = rec.eligibilityRules[0];
    if (filters.qualification !== "ALL" && primaryRule) {
      if (EDU_ORDER[primaryRule.requiredEducation] > EDU_ORDER[filters.qualification]) {
        return false;
      }
    }

    if (filters.maxAgeLimit !== null && primaryRule) {
      if (primaryRule.maxAge < filters.maxAgeLimit) {
        return false;
      }
    }

    if (filters.deadlineWindowDays !== null) {
      const endMs = new Date(rec.applicationEnd).getTime();
      const diffDays = Math.ceil((endMs - nowMs) / 86400000);
      if (diffDays < 0 || diffDays > filters.deadlineWindowDays) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case "VACANCIES_DESC":
        return b.totalVacancies - a.totalVacancies;
      case "SALARY_DESC":
        return b.estimatedInHand - a.estimatedInHand;
      case "LATEST":
        return new Date(b.notificationDate).getTime() - new Date(a.notificationDate).getTime();
      case "DEADLINE_ASC":
      default: {
        // Active jobs first by closest deadline
        const statusWeight = (s: RecruitmentStatus) =>
          s === "ACTIVE" ? 0 : s === "UPCOMING" ? 1 : s === "RESULT_ANNOUNCED" ? 2 : 3;
        const wDiff = statusWeight(a.status) - statusWeight(b.status);
        if (wDiff !== 0) return wDiff;
        return new Date(a.applicationEnd).getTime() - new Date(b.applicationEnd).getTime();
      }
    }
  });
}

export function calculateProfileCompletion(profile: UserProfile): {
  percentage: number;
  missingFields: string[];
} {
  const checks: Array<{ label: string; filled: boolean }> = [
    { label: "Full Name", filled: profile.fullName.trim().length >= 2 },
    { label: "Email Address", filled: profile.email.trim().length > 3 },
    { label: "Date of Birth", filled: Boolean(profile.dateOfBirth) },
    { label: "Social Category", filled: Boolean(profile.category) },
    { label: "Gender", filled: Boolean(profile.gender) },
    { label: "Domicile State", filled: Boolean(profile.domicileState) },
    { label: "Highest Qualification", filled: Boolean(profile.highestQualification) },
    { label: "Qualification Completion Date", filled: Boolean(profile.qualificationCompletionDate) },
    { label: "Preferred Exams", filled: profile.preferredExams.length > 0 },
    { label: "Preferred States", filled: profile.preferredStates.length > 0 },
  ];

  const completed = checks.filter((c) => c.filled).length;
  const missingFields = checks.filter((c) => !c.filled).map((c) => c.label);
  return {
    percentage: Math.round((completed / checks.length) * 100),
    missingFields,
  };
}

export function getRemainingDays(targetDateIso: string, referenceNowIso = "2026-12-02"): number {
  const target = new Date(targetDateIso).getTime();
  const ref = new Date(referenceNowIso).getTime();
  return Math.ceil((target - ref) / 86400000);
}
