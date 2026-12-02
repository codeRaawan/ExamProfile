import { getPrismaClient } from "../prisma";
import {
  Examination,
  Organization,
  PostCutoff,
  Recruitment,
  RecruitmentPost,
  RecruitmentStatus,
  VerificationStatus,
} from "@/types/examprofile";

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function listPublicOrganizations(): Promise<Organization[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.organization.findMany({
    where: { isArchived: false, isActive: true },
    orderBy: { shortName: "asc" },
  });
  return rows.map((o) => ({
    id: o.id,
    slug: o.slug,
    name: o.name,
    shortName: o.shortName,
    type: o.type as Organization["type"],
    website: o.website,
    description: o.description,
  }));
}

export async function listPublicExaminations(): Promise<Examination[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.examination.findMany({
    where: { isArchived: false, isActive: true },
    orderBy: { name: "asc" },
  });
  return rows.map((e) => ({
    id: e.id,
    slug: e.slug,
    name: e.name,
    shortName: e.shortName,
    category: e.category as Examination["category"],
    organizationId: e.organizationId,
    description: e.description,
    frequency: e.frequency as Examination["frequency"],
  }));
}

export async function listPublicRecruitments(): Promise<Recruitment[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.recruitment.findMany({
    include: {
      examination: {
        select: { organizationId: true, category: true },
      },
      vacancies: true,
      eligibilityRules: true,
      stages: { orderBy: { order: "asc" } },
      dates: { orderBy: { date: "asc" } },
      cutoffs: true,
      sources: true,
      notifications: { orderBy: { publicationDate: "desc" } },
    },
    orderBy: [{ year: "desc" }, { notificationDate: "desc" }],
  });

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    year: r.year,
    advtNumber: r.advtNumber,
    organizationId: r.examination.organizationId,
    examinationId: r.examinationId,
    category: r.examination.category as Recruitment["category"],
    department: r.department,
    state: r.state,
    status: r.status as RecruitmentStatus,
    totalVacancies: r.totalVacancies,
    payLevel: r.payLevel,
    basicPay: r.basicPay,
    estimatedGross: r.estimatedGross,
    estimatedInHand: r.estimatedInHand,
    applicationFeeGen: r.applicationFeeGen,
    applicationFeeRes: r.applicationFeeRes,
    notificationDate: toIsoDate(r.notificationDate),
    applicationStart: toIsoDate(r.applicationStart),
    applicationEnd: toIsoDate(r.applicationEnd),
    examDateText: r.examDateText,
    summary: r.summary,
    isDemoData: r.isDemoData,
    verificationStatus: r.verificationStatus as VerificationStatus,
    notifications: r.notifications.map((n) => ({
      id: n.id,
      title: n.title,
      notificationNumber: n.notificationNumber,
      notificationType: n.notificationType as NonNullable<Recruitment["notifications"]>[number]["notificationType"],
      publicationDate: toIsoDate(n.publicationDate),
      description: n.description,
      officialSourceUrl: n.officialSourceUrl,
      documentUrl: n.documentUrl ?? undefined,
      pdfUrl: n.documentUrl ?? n.officialSourceUrl,
      sourceName: "Official Portal",
      verificationStatus: n.verificationStatus as VerificationStatus,
    })),
    vacancies: r.vacancies.map((v) => ({
      id: v.id,
      postName: v.postName,
      department: v.department,
      payLevel: v.payLevel,
      ur: v.ur,
      obc: v.obc,
      sc: v.sc,
      st: v.st,
      ews: v.ews,
      pwbd: v.pwbd,
      total: v.total,
    })),
    eligibilityRules: r.eligibilityRules.map((er) => ({
      id: er.id,
      version: er.version,
      postName: er.postName ?? undefined,
      minAge: er.minAge,
      maxAge: er.maxAge,
      ageReferenceDate: toIsoDate(er.ageReferenceDate),
      relaxationObc: er.relaxationObc,
      relaxationScSt: er.relaxationScSt,
      relaxationPwbd: er.relaxationPwbd,
      requiredEducation: er.requiredEducation as Recruitment["eligibilityRules"][number]["requiredEducation"],
      qualificationDeadline: toIsoDate(er.qualificationDeadline),
      nationalityRequired: er.nationalityRequired,
      domicileState: er.domicileState ?? undefined,
      genderRequired: (er.genderRequired as Recruitment["eligibilityRules"][number]["genderRequired"]) ?? undefined,
      physicalStandards: er.physicalStandards ?? undefined,
      customConditions: er.customConditions,
      sourceReference: er.sourceReference,
    })),
    stages: r.stages.map((s) => ({
      id: s.id,
      order: s.order,
      name: s.name,
      mode: s.mode as Recruitment["stages"][number]["mode"],
      duration: s.duration,
      totalMarks: s.totalMarks,
      negativeMark: s.negativeMark ?? undefined,
      description: s.description,
    })),
    dates: r.dates.map((d) => ({
      id: d.id,
      label: d.label,
      eventType: d.eventType as Recruitment["dates"][number]["eventType"],
      date: toIsoDate(d.date),
      isTentative: d.isTentative,
    })),
    cutoffs: r.cutoffs.map((c) => ({
      id: c.id,
      year: c.year,
      stage: c.stage,
      postName: c.postName ?? undefined,
      category: c.category as Recruitment["cutoffs"][number]["category"],
      marks: c.marks,
      maxMarks: c.maxMarks,
      isDemoData: c.isDemoData,
    })),
    sources: r.sources.map((s) => ({
      id: s.id,
      title: s.title,
      sourceType: s.sourceType as NonNullable<Recruitment["sources"]>[number]["sourceType"],
      url: s.url,
      publicationDate: toIsoDate(s.publicationDate),
      lastVerifiedDate: toIsoDate(s.lastVerifiedDate),
      status: s.status as VerificationStatus,
    })),
  }));
}

export async function findPublicRecruitmentByIdOrSlug(idOrSlug: string): Promise<Recruitment | null> {
  const all = await listPublicRecruitments();
  return all.find((r) => r.id === idOrSlug || r.slug === idOrSlug) ?? null;
}

function mapDbPost(p: {
  id: string;
  slug: string;
  recruitmentId: string;
  postName: string;
  department: string;
  ministry: string;
  postingLocations: string;
  responsibilities: string;
  promotionHierarchy: string[];
  salary: {
    payLevel: string;
    basicPay: number;
    allowances: string;
    deductions: string;
    grossSalaryEstimate: number;
    inHandSalaryEstimate: number;
    isEstimate: boolean;
    source: string;
    verificationStatus: string;
  } | null;
  vacancy: {
    ur: number | null;
    obc: number | null;
    ews: number | null;
    sc: number | null;
    st: number | null;
    pwbd: number | null;
    total: number | null;
    source: string;
    verificationStatus: string;
  } | null;
  eligibility: {
    version: string;
    minAge: number;
    maxAge: number;
    ageReferenceDate: Date;
    qualification: string;
    requiredEducation: string;
    physicalStandards: string | null;
    postSpecificNotes: string[];
    source: string;
    verificationStatus: string;
  } | null;
}): RecruitmentPost {
  return {
    id: p.id,
    slug: p.slug,
    recruitmentId: p.recruitmentId,
    postName: p.postName,
    department: p.department,
    ministry: p.ministry,
    postingLocations: p.postingLocations,
    responsibilities: p.responsibilities,
    promotionHierarchy: p.promotionHierarchy,
    salary: p.salary
      ? {
          payLevel: p.salary.payLevel,
          basicPay: p.salary.basicPay,
          allowances: p.salary.allowances,
          deductions: p.salary.deductions,
          grossSalaryEstimate: p.salary.grossSalaryEstimate,
          inHandSalaryEstimate: p.salary.inHandSalaryEstimate,
          isEstimate: p.salary.isEstimate,
          source: p.salary.source,
          verificationStatus: p.salary.verificationStatus as VerificationStatus,
        }
      : {
          payLevel: "As per 7th CPC",
          basicPay: 0,
          allowances: "",
          deductions: "",
          grossSalaryEstimate: 0,
          inHandSalaryEstimate: 0,
          isEstimate: true,
          source: "Official Notification",
          verificationStatus: "UNVERIFIED",
        },
    vacancy: p.vacancy
      ? {
          ur: p.vacancy.ur,
          obc: p.vacancy.obc,
          ews: p.vacancy.ews,
          sc: p.vacancy.sc,
          st: p.vacancy.st,
          pwbd: p.vacancy.pwbd,
          total: p.vacancy.total,
          source: p.vacancy.source,
          verificationStatus: p.vacancy.verificationStatus as VerificationStatus,
        }
      : {
          ur: null,
          obc: null,
          ews: null,
          sc: null,
          st: null,
          pwbd: null,
          total: null,
          source: "Official Notification",
          verificationStatus: "UNVERIFIED",
        },
    eligibility: p.eligibility
      ? {
          version: p.eligibility.version,
          minAge: p.eligibility.minAge,
          maxAge: p.eligibility.maxAge,
          ageReferenceDate: toIsoDate(p.eligibility.ageReferenceDate),
          qualification: p.eligibility.qualification,
          requiredEducation: p.eligibility.requiredEducation as RecruitmentPost["eligibility"]["requiredEducation"],
          physicalStandards: p.eligibility.physicalStandards ?? undefined,
          postSpecificNotes: p.eligibility.postSpecificNotes,
          source: p.eligibility.source,
          verificationStatus: p.eligibility.verificationStatus as VerificationStatus,
        }
      : {
          version: "1.0",
          minAge: 18,
          maxAge: 30,
          ageReferenceDate: "2026-01-01",
          qualification: "Check official notification",
          requiredEducation: "GRADUATE",
          postSpecificNotes: [],
          source: "Official Notification",
          verificationStatus: "UNVERIFIED",
        },
  };
}

export async function listPublicPostsForRecruitment(recruitmentIdOrSlug: string): Promise<RecruitmentPost[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.recruitmentPost.findMany({
    where: {
      OR: [
        { recruitmentId: recruitmentIdOrSlug },
        { recruitment: { slug: recruitmentIdOrSlug } },
      ],
    },
    include: {
      salary: true,
      vacancy: true,
      eligibility: true,
    },
    orderBy: { postName: "asc" },
  });
  return rows.map(mapDbPost);
}

export async function findPublicPostByIdOrSlug(postIdOrSlug: string): Promise<RecruitmentPost | null> {
  const prisma = getPrismaClient();
  const row = await prisma.recruitmentPost.findFirst({
    where: {
      OR: [{ id: postIdOrSlug }, { slug: postIdOrSlug }],
    },
    include: {
      salary: true,
      vacancy: true,
      eligibility: true,
    },
  });
  return row ? mapDbPost(row) : null;
}

export async function listPublicPostCutoffs(postIdOrSlug: string): Promise<PostCutoff[]> {
  const prisma = getPrismaClient();
  const post = await prisma.recruitmentPost.findFirst({
    where: { OR: [{ id: postIdOrSlug }, { slug: postIdOrSlug }] },
    select: { id: true },
  });
  if (!post) return [];
  const rows = await prisma.postCutoff.findMany({
    where: { postId: post.id },
    orderBy: [{ year: "desc" }, { stage: "asc" }],
  });
  return rows.map((c) => ({
    id: c.id,
    recruitmentId: c.recruitmentId,
    postId: c.postId,
    year: c.year,
    stage: c.stage,
    classification: c.classification as PostCutoff["classification"],
    category: c.category as PostCutoff["category"],
    cutoffValue: c.cutoffValue,
    maxMarks: c.maxMarks,
    methodology: c.methodology as PostCutoff["methodology"],
    officialSource: c.officialSource,
    verificationStatus: c.verificationStatus as VerificationStatus,
  }));
}

export async function listPublicSyllabiAndPapers(params?: {
  examinationId?: string;
  recruitmentId?: string;
  includeHistorical?: boolean;
}) {
  const prisma = getPrismaClient();
  const includeHistorical = params?.includeHistorical ?? true;
  const syllabi = await prisma.syllabus.findMany({
    where: {
      ...(params?.examinationId ? { examinationId: params.examinationId } : {}),
      ...(params?.recruitmentId ? { recruitmentId: params.recruitmentId } : {}),
      ...(includeHistorical ? {} : { isHistorical: false }),
    },
    include: {
      examination: { select: { id: true, slug: true, name: true, shortName: true } },
      recruitment: { select: { id: true, slug: true, title: true, year: true } },
      subjects: {
        orderBy: { order: "asc" },
        include: {
          topics: { orderBy: { unit: "asc" } },
        },
      },
    },
    orderBy: [{ effectiveYear: "desc" }, { createdAt: "desc" }],
  });

  const papers = await prisma.previousYearPaper.findMany({
    where: {
      ...(params?.examinationId ? { examinationId: params.examinationId } : {}),
    },
    orderBy: [{ year: "desc" }, { stage: "asc" }],
  });

  return { syllabi, papers };
}
