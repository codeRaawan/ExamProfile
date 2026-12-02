import "dotenv/config";
import { ORGANIZATIONS } from "../src/data/organizations";
import { EXAMINATIONS } from "../src/data/examinations";
import { RECRUITMENTS } from "../src/data/recruitments";
import { POST_CUTOFFS, RECRUITMENT_POSTS } from "../src/data/posts";
import { SYLLABI, PREVIOUS_YEAR_PAPERS } from "../src/data/examinationIntelligence";
import {
  DEFAULT_APPLICATIONS,
  DEFAULT_DOCUMENTS,
  DEFAULT_USER_PROFILE,
} from "../src/data/defaultUser";
import { assertDevDatabaseTarget } from "../src/lib/db/errors";
import { getPrismaClient, withDatabaseTransaction } from "../src/lib/db/prisma";

function toDate(value: string | undefined, fallback = "2026-01-01"): Date {
  const parsed = new Date(value && value.trim() ? value : fallback);
  return Number.isNaN(parsed.getTime()) ? new Date(fallback) : parsed;
}

export async function runSeed() {
  assertDevDatabaseTarget();
  const prisma = getPrismaClient();

  const summary = await withDatabaseTransaction(async (tx) => {
    // 1. Organizations
    for (const org of ORGANIZATIONS) {
      await tx.organization.upsert({
        where: { id: org.id },
        create: {
          id: org.id,
          slug: org.slug,
          name: org.name,
          shortName: org.shortName,
          type: org.type,
          website: org.website,
          portalUrl: org.portalUrl ?? org.website,
          headquarters: org.headquarters ?? null,
          contactInfo: org.contactInfo ?? null,
          logoUrl: org.logoUrl ?? null,
          isActive: org.isActive ?? true,
          verificationStatus: org.verificationStatus ?? "ILLUSTRATIVE_DEMO",
          sourceMetadata: org.sourceMetadata ?? "ExamProfile Demo Seed (src/data/organizations.ts)",
          state: org.state ?? null,
          description: org.description,
        },
        update: {
          slug: org.slug,
          name: org.name,
          shortName: org.shortName,
          type: org.type,
          website: org.website,
          portalUrl: org.portalUrl ?? org.website,
          isActive: org.isActive ?? true,
          verificationStatus: org.verificationStatus ?? "ILLUSTRATIVE_DEMO",
          state: org.state ?? null,
          description: org.description,
        },
      });
    }

    // 2. Examinations
    for (const exam of EXAMINATIONS) {
      await tx.examination.upsert({
        where: { id: exam.id },
        create: {
          id: exam.id,
          slug: exam.slug,
          name: exam.name,
          shortName: exam.shortName,
          category: exam.category,
          organizationId: exam.organizationId,
          conductingAuthority: exam.conductingAuthority ?? null,
          examUrl: exam.examUrl ?? null,
          languageAvailability: exam.languageAvailability ?? null,
          isActive: exam.isActive ?? true,
          verificationStatus: "ILLUSTRATIVE_DEMO",
          description: exam.description,
          frequency: exam.frequency,
        },
        update: {
          slug: exam.slug,
          name: exam.name,
          shortName: exam.shortName,
          category: exam.category,
          organizationId: exam.organizationId,
          isActive: exam.isActive ?? true,
          description: exam.description,
          frequency: exam.frequency,
        },
      });
    }

    // 3. Recruitments + child tables + initial RecruitmentNotification
    for (const rec of RECRUITMENTS) {
      await tx.recruitment.upsert({
        where: { id: rec.id },
        create: {
          id: rec.id,
          slug: rec.slug,
          title: rec.title,
          year: rec.year,
          advtNumber: rec.advtNumber,
          examinationId: rec.examinationId,
          department: rec.department,
          state: rec.state,
          status: rec.status,
          totalVacancies: rec.totalVacancies,
          payLevel: rec.payLevel,
          basicPay: rec.basicPay,
          estimatedGross: rec.estimatedGross,
          estimatedInHand: rec.estimatedInHand,
          applicationFeeGen: rec.applicationFeeGen,
          applicationFeeRes: rec.applicationFeeRes,
          notificationDate: toDate(rec.notificationDate),
          applicationStart: toDate(rec.applicationStart),
          applicationEnd: toDate(rec.applicationEnd),
          examDateText: rec.examDateText,
          summary: rec.summary,
          isDemoData: rec.isDemoData,
          verificationStatus: rec.verificationStatus,
        },
        update: {
          slug: rec.slug,
          title: rec.title,
          year: rec.year,
          advtNumber: rec.advtNumber,
          examinationId: rec.examinationId,
          department: rec.department,
          state: rec.state,
          status: rec.status,
          totalVacancies: rec.totalVacancies,
          payLevel: rec.payLevel,
          basicPay: rec.basicPay,
          estimatedGross: rec.estimatedGross,
          estimatedInHand: rec.estimatedInHand,
          applicationFeeGen: rec.applicationFeeGen,
          applicationFeeRes: rec.applicationFeeRes,
          notificationDate: toDate(rec.notificationDate),
          applicationStart: toDate(rec.applicationStart),
          applicationEnd: toDate(rec.applicationEnd),
          examDateText: rec.examDateText,
          summary: rec.summary,
          isDemoData: rec.isDemoData,
          verificationStatus: rec.verificationStatus,
        },
      });

      // Upsert primary RecruitmentNotification cleanly by (recruitmentId, notificationNumber)
      const primarySourceUrl = rec.sources[0]?.url ?? "https://india.gov.in";
      await tx.recruitmentNotification.upsert({
        where: {
          recruitmentId_notificationNumber: {
            recruitmentId: rec.id,
            notificationNumber: rec.advtNumber,
          },
        },
        create: {
          recruitmentId: rec.id,
          title: `${rec.title} — Official Notification`,
          notificationNumber: rec.advtNumber,
          notificationType: "ORIGINAL",
          publicationDate: toDate(rec.notificationDate),
          description: rec.summary,
          officialSourceUrl: primarySourceUrl,
          documentUrl: primarySourceUrl,
          verificationStatus: rec.verificationStatus,
          publicationStatus: "PUBLISHED",
        },
        update: {
          title: `${rec.title} — Official Notification`,
          publicationDate: toDate(rec.notificationDate),
          description: rec.summary,
          officialSourceUrl: primarySourceUrl,
          verificationStatus: rec.verificationStatus,
        },
      });

      // Idempotent child replacement for vacancies, rules, stages, dates, cutoffs, sources
      await tx.recruitmentVacancy.deleteMany({ where: { recruitmentId: rec.id } });
      if (rec.vacancies.length > 0) {
        await tx.recruitmentVacancy.createMany({
          data: rec.vacancies.map((v) => ({
            id: v.id,
            recruitmentId: rec.id,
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
        });
      }

      await tx.eligibilityRule.deleteMany({ where: { recruitmentId: rec.id } });
      if (rec.eligibilityRules.length > 0) {
        await tx.eligibilityRule.createMany({
          data: rec.eligibilityRules.map((r) => ({
            id: r.id,
            recruitmentId: rec.id,
            version: r.version,
            postName: r.postName ?? null,
            minAge: r.minAge,
            maxAge: r.maxAge,
            ageReferenceDate: toDate(r.ageReferenceDate),
            relaxationObc: r.relaxationObc,
            relaxationScSt: r.relaxationScSt,
            relaxationPwbd: r.relaxationPwbd,
            requiredEducation: r.requiredEducation,
            qualificationDeadline: toDate(r.qualificationDeadline),
            nationalityRequired: r.nationalityRequired,
            domicileState: r.domicileState ?? null,
            genderRequired: r.genderRequired ?? null,
            physicalStandards: r.physicalStandards ?? null,
            customConditions: r.customConditions,
            sourceReference: r.sourceReference,
          })),
        });
      }

      await tx.recruitmentStage.deleteMany({ where: { recruitmentId: rec.id } });
      if (rec.stages.length > 0) {
        await tx.recruitmentStage.createMany({
          data: rec.stages.map((s) => ({
            id: s.id,
            recruitmentId: rec.id,
            order: s.order,
            name: s.name,
            mode: s.mode,
            duration: s.duration,
            totalMarks: s.totalMarks,
            negativeMark: s.negativeMark ?? null,
            description: s.description,
          })),
        });
      }

      await tx.recruitmentDate.deleteMany({ where: { recruitmentId: rec.id } });
      if (rec.dates.length > 0) {
        await tx.recruitmentDate.createMany({
          data: rec.dates.map((d) => ({
            id: d.id,
            recruitmentId: rec.id,
            label: d.label,
            eventType: d.eventType,
            date: toDate(d.date),
            isTentative: d.isTentative,
          })),
        });
      }

      await tx.recruitmentCutoff.deleteMany({ where: { recruitmentId: rec.id } });
      if (rec.cutoffs.length > 0) {
        await tx.recruitmentCutoff.createMany({
          data: rec.cutoffs.map((c) => ({
            id: c.id,
            recruitmentId: rec.id,
            year: c.year,
            stage: c.stage,
            postName: c.postName ?? null,
            category: c.category,
            marks: c.marks,
            maxMarks: c.maxMarks,
            isDemoData: c.isDemoData,
          })),
        });
      }

      await tx.officialSource.deleteMany({ where: { recruitmentId: rec.id } });
      if (rec.sources.length > 0) {
        await tx.officialSource.createMany({
          data: rec.sources.map((src) => ({
            id: src.id,
            recruitmentId: rec.id,
            title: src.title,
            sourceType: src.sourceType,
            url: src.url,
            publicationDate: toDate(src.publicationDate),
            lastVerifiedDate: toDate(src.lastVerifiedDate),
            status: src.status,
          })),
        });
      }
    }

    // 4. Recruitment Posts + PostSalary + PostVacancy + PostEligibilityRule
    for (const post of RECRUITMENT_POSTS) {
      await tx.recruitmentPost.upsert({
        where: { id: post.id },
        create: {
          id: post.id,
          slug: post.slug,
          recruitmentId: post.recruitmentId,
          postName: post.postName,
          department: post.department,
          ministry: post.ministry,
          postingLocations: post.postingLocations,
          responsibilities: post.responsibilities,
          promotionHierarchy: post.promotionHierarchy,
        },
        update: {
          slug: post.slug,
          recruitmentId: post.recruitmentId,
          postName: post.postName,
          department: post.department,
          ministry: post.ministry,
          postingLocations: post.postingLocations,
          responsibilities: post.responsibilities,
          promotionHierarchy: post.promotionHierarchy,
        },
      });

      await tx.postSalary.upsert({
        where: { postId: post.id },
        create: {
          postId: post.id,
          payLevel: post.salary.payLevel,
          basicPay: post.salary.basicPay,
          allowances: post.salary.allowances,
          deductions: post.salary.deductions,
          grossSalaryEstimate: post.salary.grossSalaryEstimate,
          inHandSalaryEstimate: post.salary.inHandSalaryEstimate,
          isEstimate: post.salary.isEstimate,
          source: post.salary.source,
          verificationStatus: post.salary.verificationStatus,
        },
        update: {
          payLevel: post.salary.payLevel,
          basicPay: post.salary.basicPay,
          allowances: post.salary.allowances,
          deductions: post.salary.deductions,
          grossSalaryEstimate: post.salary.grossSalaryEstimate,
          inHandSalaryEstimate: post.salary.inHandSalaryEstimate,
          isEstimate: post.salary.isEstimate,
          source: post.salary.source,
          verificationStatus: post.salary.verificationStatus,
        },
      });

      await tx.postVacancy.upsert({
        where: { postId: post.id },
        create: {
          postId: post.id,
          ur: post.vacancy.ur,
          obc: post.vacancy.obc,
          ews: post.vacancy.ews,
          sc: post.vacancy.sc,
          st: post.vacancy.st,
          pwbd: post.vacancy.pwbd,
          total: post.vacancy.total,
          source: post.vacancy.source,
          verificationStatus: post.vacancy.verificationStatus,
        },
        update: {
          ur: post.vacancy.ur,
          obc: post.vacancy.obc,
          ews: post.vacancy.ews,
          sc: post.vacancy.sc,
          st: post.vacancy.st,
          pwbd: post.vacancy.pwbd,
          total: post.vacancy.total,
          source: post.vacancy.source,
          verificationStatus: post.vacancy.verificationStatus,
        },
      });

      await tx.postEligibilityRule.upsert({
        where: { postId: post.id },
        create: {
          postId: post.id,
          version: post.eligibility.version,
          minAge: post.eligibility.minAge,
          maxAge: post.eligibility.maxAge,
          ageReferenceDate: toDate(post.eligibility.ageReferenceDate),
          qualification: post.eligibility.qualification,
          requiredEducation: post.eligibility.requiredEducation,
          physicalStandards: post.eligibility.physicalStandards ?? null,
          postSpecificNotes: post.eligibility.postSpecificNotes ?? [],
          source: post.eligibility.source,
          verificationStatus: post.eligibility.verificationStatus,
        },
        update: {
          version: post.eligibility.version,
          minAge: post.eligibility.minAge,
          maxAge: post.eligibility.maxAge,
          ageReferenceDate: toDate(post.eligibility.ageReferenceDate),
          qualification: post.eligibility.qualification,
          requiredEducation: post.eligibility.requiredEducation,
          physicalStandards: post.eligibility.physicalStandards ?? null,
          postSpecificNotes: post.eligibility.postSpecificNotes ?? [],
          source: post.eligibility.source,
          verificationStatus: post.eligibility.verificationStatus,
        },
      });
    }

    // 5. Post Cutoffs
    for (const pcut of POST_CUTOFFS) {
      await tx.postCutoff.upsert({
        where: { id: pcut.id },
        create: {
          id: pcut.id,
          recruitmentId: pcut.recruitmentId,
          postId: pcut.postId,
          year: pcut.year,
          stage: pcut.stage,
          classification: pcut.classification,
          category: pcut.category,
          cutoffValue: pcut.cutoffValue,
          maxMarks: pcut.maxMarks,
          methodology: pcut.methodology,
          officialSource: pcut.officialSource,
          verificationStatus: pcut.verificationStatus,
        },
        update: {
          recruitmentId: pcut.recruitmentId,
          postId: pcut.postId,
          year: pcut.year,
          stage: pcut.stage,
          classification: pcut.classification,
          category: pcut.category,
          cutoffValue: pcut.cutoffValue,
          maxMarks: pcut.maxMarks,
          methodology: pcut.methodology,
          officialSource: pcut.officialSource,
          verificationStatus: pcut.verificationStatus,
        },
      });
    }

    // 6. Syllabi & Previous Year Papers
    for (const syl of SYLLABI) {
      await tx.syllabus.upsert({
        where: { id: syl.id },
        create: {
          id: syl.id,
          examinationId: syl.examinationId,
          version: syl.version,
          title: syl.title,
        },
        update: {
          examinationId: syl.examinationId,
          version: syl.version,
          title: syl.title,
        },
      });

      await tx.syllabusSubject.deleteMany({ where: { syllabusId: syl.id } });
      for (const [idx, subj] of syl.subjects.entries()) {
        await tx.syllabusSubject.create({
          data: {
            id: subj.id,
            syllabusId: syl.id,
            name: subj.name,
            order: idx + 1,
            topics: {
              create: subj.topics.map((t) => ({
                id: t.id,
                unit: t.unit,
                topic: t.topic,
                subtopics: t.subtopics,
              })),
            },
          },
        });
      }
    }

    for (const pyq of PREVIOUS_YEAR_PAPERS) {
      await tx.previousYearPaper.upsert({
        where: { id: pyq.id },
        create: {
          id: pyq.id,
          examinationId: pyq.examinationId,
          year: pyq.year,
          stage: pyq.stage,
          shift: pyq.shift,
          language: pyq.language,
          paperUrl: pyq.paperUrl,
          answerKeyUrl: pyq.answerKeyUrl,
          topicTags: pyq.topicTags,
          difficulty: pyq.difficulty,
          verificationStatus: pyq.verificationStatus,
        },
        update: {
          examinationId: pyq.examinationId,
          year: pyq.year,
          stage: pyq.stage,
          shift: pyq.shift,
          language: pyq.language,
          paperUrl: pyq.paperUrl,
          answerKeyUrl: pyq.answerKeyUrl,
          topicTags: pyq.topicTags,
          difficulty: pyq.difficulty,
          verificationStatus: pyq.verificationStatus,
        },
      });
    }

    // 7. Default Demo User Profile, Documents, and Applications
    await tx.userProfile.upsert({
      where: { id: DEFAULT_USER_PROFILE.id },
      create: {
        id: DEFAULT_USER_PROFILE.id,
        fullName: DEFAULT_USER_PROFILE.fullName,
        email: DEFAULT_USER_PROFILE.email,
        dateOfBirth: toDate(DEFAULT_USER_PROFILE.dateOfBirth),
        category: DEFAULT_USER_PROFILE.category,
        gender: DEFAULT_USER_PROFILE.gender ?? null,
        domicileState: DEFAULT_USER_PROFILE.domicileState ?? null,
        nationality: DEFAULT_USER_PROFILE.nationality,
        highestQualification: DEFAULT_USER_PROFILE.highestQualification,
        qualificationCompletionDate: toDate(DEFAULT_USER_PROFILE.qualificationCompletionDate),
        additionalQualifications: DEFAULT_USER_PROFILE.additionalQualifications,
        preferredExams: DEFAULT_USER_PROFILE.preferredExams,
        preferredStates: DEFAULT_USER_PROFILE.preferredStates,
        isPwbd: DEFAULT_USER_PROFILE.isPwbd,
      },
      update: {
        fullName: DEFAULT_USER_PROFILE.fullName,
        category: DEFAULT_USER_PROFILE.category,
        domicileState: DEFAULT_USER_PROFILE.domicileState ?? null,
        highestQualification: DEFAULT_USER_PROFILE.highestQualification,
      },
    });

    for (const doc of DEFAULT_DOCUMENTS) {
      await tx.userDocumentMetadata.upsert({
        where: { id: doc.id },
        create: {
          id: doc.id,
          userId: DEFAULT_USER_PROFILE.id,
          title: doc.title,
          category: doc.category,
          fileName: doc.fileName,
          fileSizeKb: doc.fileSizeKb,
          expiryDate: doc.expiryDate ? toDate(doc.expiryDate) : null,
          uploadedAt: toDate(doc.uploadedAt),
        },
        update: {
          title: doc.title,
          category: doc.category,
          fileName: doc.fileName,
          fileSizeKb: doc.fileSizeKb,
          expiryDate: doc.expiryDate ? toDate(doc.expiryDate) : null,
        },
      });
    }

    for (const app of DEFAULT_APPLICATIONS) {
      const existingActive = await tx.userApplication.findFirst({
        where: {
          userId: DEFAULT_USER_PROFILE.id,
          recruitmentId: app.recruitmentId,
          isArchived: false,
        },
      });
      if (existingActive) {
        await tx.userApplication.update({
          where: { id: existingActive.id },
          data: {
            status: app.status,
            applicationNumber: app.applicationNumber || null,
            registrationNumber: app.registrationNumber || null,
            applicationDate: app.applicationDate ? toDate(app.applicationDate) : null,
            feePaid: app.feePaid ?? null,
            notes: app.notes ?? null,
            attachedDocIds: app.attachedDocIds,
          },
        });
      } else {
        await tx.userApplication.create({
          data: {
            id: app.id,
            userId: DEFAULT_USER_PROFILE.id,
            recruitmentId: app.recruitmentId,
            status: app.status,
            applicationNumber: app.applicationNumber || null,
            registrationNumber: app.registrationNumber || null,
            applicationDate: app.applicationDate ? toDate(app.applicationDate) : null,
            feePaid: app.feePaid ?? null,
            notes: app.notes ?? null,
            attachedDocIds: app.attachedDocIds,
            isArchived: false,
          },
        });
      }
    }

    return {
      organizations: ORGANIZATIONS.length,
      examinations: EXAMINATIONS.length,
      recruitments: RECRUITMENTS.length,
      posts: RECRUITMENT_POSTS.length,
      postCutoffs: POST_CUTOFFS.length,
      syllabi: SYLLABI.length,
      previousYearPapers: PREVIOUS_YEAR_PAPERS.length,
      applications: DEFAULT_APPLICATIONS.length,
    };
  });

  await prisma.$disconnect();
  return summary;
}

if (require.main === module) {
  runSeed()
    .then((summary) => {
      console.log("ExamProfile Stage 2 seed completed:", summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error("ExamProfile Stage 2 seed failed:", err);
      process.exit(1);
    });
}
