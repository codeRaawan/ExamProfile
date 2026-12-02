import "dotenv/config";
import fs from "fs";
import {
  FreshnessStatus,
  PrismaClient,
  ProvenanceVerificationStatus,
  SourceClassification,
} from "@prisma/client";
import { isOfficialGovernmentUrl } from "../src/lib/monitoringEngine";
import {
  computeFreshnessStatus,
  computeNextReviewDate,
  recordFieldProvenance,
} from "../src/lib/db/repositories/sourceProvenance";

const prisma = new PrismaClient();

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function csvEscape(val: unknown): string {
  const s = String(val ?? "");
  return s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

function classifySource(sourceType: string): SourceClassification {
  switch (sourceType.toUpperCase()) {
    case "NOTIFICATION_PDF":
      return "OFFICIAL_NOTIFICATION";
    case "ADMIT_CARD_NOTICE":
      return "OFFICIAL_ADMIT_CARD";
    case "RESULT_NOTICE":
      return "OFFICIAL_RESULT";
    case "CUTOFF_NOTICE":
      return "OFFICIAL_CUTOFF_NOTICE";
    default:
      return "OFFICIAL_RECRUITMENT_PORTAL";
  }
}

async function main() {
  const actor = { actorId: "p3-reconciliation-engine", actorRole: "SUPER_ADMIN" };
  const before = {
    officialSources: await prisma.officialSource.count(),
    fieldProvenance: await prisma.fieldProvenance.count(),
    fieldProvenanceHistory: await prisma.fieldProvenanceHistory.count(),
    researchBacklogItems: await prisma.researchBacklogItem.count(),
  };

  // 1. Reconcile all existing OfficialSource records
  const sources = await prisma.officialSource.findMany({
    include: {
      recruitment: {
        include: {
          examination: {
            include: { organization: true },
          },
        },
      },
    },
    orderBy: { id: "asc" },
  });

  const sourceCsvRows = [
    "sourceId,recruitmentId,organisation,examination,url,urlValidOfficial,classification,trustLevel,publicationDate,lastVerifiedDate,freshnessStatus,verificationStatus,linkedFactsCount",
  ];

  for (const src of sources) {
    const urlCheck = isOfficialGovernmentUrl(src.url);
    const classification = classifySource(src.sourceType);
    const freshness: FreshnessStatus = computeFreshnessStatus({
      lastVerifiedAt: src.status === "VERIFIED" ? src.lastVerifiedDate : null,
      verificationStatus: src.status === "VERIFIED" ? "VERIFIED" : "PENDING_RESEARCH",
    });

    await prisma.officialSource.update({
      where: { id: src.id },
      data: {
        organizationId: src.recruitment.examination.organizationId,
        examinationId: src.recruitment.examinationId,
        sourceOrganization: src.recruitment.examination.organization.name,
        classification,
        trustLevel: urlCheck.valid ? "OFFICIAL_PRIMARY" : "UNVERIFIED_EXTERNAL",
        lastCheckedAt: new Date(),
        lastSuccessfulCheckAt: urlCheck.valid ? new Date() : null,
        nextReviewDate: computeNextReviewDate("GENERAL", src.lastVerifiedDate),
        freshnessStatus: freshness,
      },
    });
  }

  // 2. Import and reconcile all 74 P2 Research Backlog items
  const backlogContent = fs.readFileSync("p2_official_research_backlog.csv", "utf8");
  const backlogLines = backlogContent.trim().split(/\r?\n/).slice(1);
  let importedBacklog = 0;

  for (const line of backlogLines) {
    if (!line.trim()) continue;
    const [recruitmentId, postId, fieldCategory, currentStatus, reason, officialPortal] =
      parseCsvLine(line);
    const dedupeKey = `${recruitmentId}::${postId || "REC"}::${fieldCategory}`;
    const status: ProvenanceVerificationStatus =
      currentStatus === "PENDING_RESEARCH" ? "PENDING_RESEARCH" : "PENDING_VERIFICATION";

    await prisma.researchBacklogItem.upsert({
      where: { dedupeKey },
      update: {
        reason,
        officialSourceUrl: officialPortal || null,
        status,
        lastResearchDate: new Date("2026-12-03"),
      },
      create: {
        dedupeKey,
        recruitmentId,
        postId: postId || null,
        informationCategory: fieldCategory,
        missingField: fieldCategory,
        reason,
        officialSourceUrl: officialPortal || null,
        status,
        lastResearchDate: new Date("2026-12-03"),
        resolutionNotes: "Imported from P2 research backlog; awaiting official PDF/notice publication.",
      },
    });
    importedBacklog++;
  }

  // 3. Populate Recruitment-level & Post-level FieldProvenance
  const recruitments = await prisma.recruitment.findMany({
    include: {
      sources: { orderBy: { lastVerifiedDate: "desc" } },
      posts: { include: { salary: true, vacancy: true, eligibility: true } },
    },
    orderBy: { id: "asc" },
  });

  for (const rec of recruitments) {
    const primarySrc = rec.sources[0];
    if (!primarySrc) continue;

    const vacStatus: ProvenanceVerificationStatus =
      rec.totalVacancies > 0 && primarySrc.status === "VERIFIED"
        ? "VERIFIED"
        : "PENDING_RESEARCH";

    await recordFieldProvenance(
      {
        entityType: "RECRUITMENT",
        entityId: rec.id,
        recruitmentId: rec.id,
        fieldIdentifier: "totalVacancies",
        informationCategory: "VACANCY",
        currentValue: rec.totalVacancies > 0 ? String(rec.totalVacancies) : "Awaited",
        sourceId: primarySrc.id,
        clauseReference: rec.advtNumber,
        effectiveDate: rec.notificationDate,
        verificationStatus: vacStatus,
      },
      actor
    );

    await recordFieldProvenance(
      {
        entityType: "RECRUITMENT",
        entityId: rec.id,
        recruitmentId: rec.id,
        fieldIdentifier: "examDateText",
        informationCategory: "EXAM_DATE",
        currentValue: rec.examDateText,
        sourceId: primarySrc.id,
        clauseReference: rec.advtNumber,
        effectiveDate: rec.notificationDate,
        verificationStatus: primarySrc.status === "VERIFIED" ? "VERIFIED" : "PENDING_VERIFICATION",
      },
      actor
    );

    await recordFieldProvenance(
      {
        entityType: "RECRUITMENT",
        entityId: rec.id,
        recruitmentId: rec.id,
        fieldIdentifier: "payLevel",
        informationCategory: "SALARY",
        currentValue: rec.payLevel,
        sourceId: primarySrc.id,
        clauseReference: rec.advtNumber,
        verificationStatus: "VERIFIED",
      },
      actor
    );

    for (const post of rec.posts) {
      if (post.salary) {
        await recordFieldProvenance(
          {
            entityType: "POST",
            entityId: post.id,
            recruitmentId: rec.id,
            postId: post.id,
            fieldIdentifier: "salary.payLevel",
            informationCategory: "SALARY",
            currentValue: `${post.salary.payLevel} (Basic ₹${post.salary.basicPay})`,
            sourceId: primarySrc.id,
            clauseReference: post.salary.source,
            verificationStatus:
              post.salary.verificationStatus === "VERIFIED" ? "VERIFIED" : "PENDING_VERIFICATION",
          },
          actor
        );
      }

      if (post.eligibility) {
        await recordFieldProvenance(
          {
            entityType: "POST",
            entityId: post.id,
            recruitmentId: rec.id,
            postId: post.id,
            fieldIdentifier: "eligibility.ageAndQualification",
            informationCategory: "ELIGIBILITY",
            currentValue: `${post.eligibility.minAge}-${post.eligibility.maxAge} yrs | ${post.eligibility.qualification}`,
            sourceId: primarySrc.id,
            clauseReference: post.eligibility.source,
            verificationStatus:
              post.eligibility.verificationStatus === "VERIFIED"
                ? "VERIFIED"
                : "PENDING_VERIFICATION",
          },
          actor
        );
      }

      if (post.vacancy) {
        await recordFieldProvenance(
          {
            entityType: "POST",
            entityId: post.id,
            recruitmentId: rec.id,
            postId: post.id,
            fieldIdentifier: "vacancy.total",
            informationCategory: "VACANCY",
            currentValue:
              post.vacancy.total !== null ? String(post.vacancy.total) : "Pending PDF Break-up",
            sourceId: primarySrc.id,
            clauseReference: post.vacancy.source,
            verificationStatus:
              post.vacancy.total !== null && post.vacancy.verificationStatus === "VERIFIED"
                ? "VERIFIED"
                : "PENDING_RESEARCH",
          },
          actor
        );
      }
    }
  }

  // 4. Generate all required P3 CSV/JSON outputs from live DB
  const [finalSources, finalProvenance, finalBacklog] = await Promise.all([
    prisma.officialSource.findMany({
      include: {
        recruitment: { include: { examination: { include: { organization: true } } } },
        _count: { select: { provenanceEntries: true } },
      },
      orderBy: { id: "asc" },
    }),
    prisma.fieldProvenance.findMany({
      include: {
        source: { select: { id: true, title: true, url: true } },
      },
      orderBy: [{ entityType: "asc" }, { entityId: "asc" }, { fieldIdentifier: "asc" }],
    }),
    prisma.researchBacklogItem.findMany({ orderBy: { dedupeKey: "asc" } }),
  ]);

  for (const src of finalSources) {
    const urlCheck = isOfficialGovernmentUrl(src.url);
    sourceCsvRows.push(
      [
        src.id,
        src.recruitmentId,
        src.recruitment.examination.organization.shortName,
        src.recruitment.examination.name,
        src.url,
        urlCheck.valid,
        src.classification,
        src.trustLevel,
        src.publicationDate.toISOString().slice(0, 10),
        src.lastVerifiedDate.toISOString().slice(0, 10),
        src.freshnessStatus,
        src.status,
        src._count.provenanceEntries,
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  fs.writeFileSync("p3_source_verification_inventory.csv", sourceCsvRows.join("\n"), "utf8");

  const provRows = [
    "provenanceId,entityType,entityId,recruitmentId,postId,fieldIdentifier,informationCategory,currentValue,supersededValue,sourceId,sourceUrl,verificationStatus,freshnessStatus,isConflict,verifiedAt",
  ];
  const conflictRows = [
    "provenanceId,entityType,entityId,fieldIdentifier,currentValue,sourceId,sourceUrl,notes",
  ];
  const staleRows = [
    "provenanceId,entityType,entityId,fieldIdentifier,informationCategory,freshnessStatus,verificationStatus,nextReviewDate,sourceUrl",
  ];

  for (const p of finalProvenance) {
    provRows.push(
      [
        p.id,
        p.entityType,
        p.entityId,
        p.recruitmentId ?? "",
        p.postId ?? "",
        p.fieldIdentifier,
        p.informationCategory,
        p.currentValue,
        p.supersededValue ?? "",
        p.sourceId,
        p.source.url,
        p.verificationStatus,
        p.freshnessStatus,
        p.isConflict,
        p.verifiedAt ? p.verifiedAt.toISOString().slice(0, 10) : "",
      ]
        .map(csvEscape)
        .join(",")
    );

    if (p.isConflict || p.verificationStatus === "CONFLICTING") {
      conflictRows.push(
        [
          p.id,
          p.entityType,
          p.entityId,
          p.fieldIdentifier,
          p.currentValue,
          p.sourceId,
          p.source.url,
          p.notes ?? "",
        ]
          .map(csvEscape)
          .join(",")
      );
    }

    if (p.freshnessStatus === "STALE" || p.freshnessStatus === "REVIEW_DUE") {
      staleRows.push(
        [
          p.id,
          p.entityType,
          p.entityId,
          p.fieldIdentifier,
          p.informationCategory,
          p.freshnessStatus,
          p.verificationStatus,
          p.nextReviewDate ? p.nextReviewDate.toISOString().slice(0, 10) : "",
          p.source.url,
        ]
          .map(csvEscape)
          .join(",")
      );
    }
  }

  fs.writeFileSync("p3_field_provenance_inventory.csv", provRows.join("\n"), "utf8");
  fs.writeFileSync("p3_conflicting_information_report.csv", conflictRows.join("\n"), "utf8");
  fs.writeFileSync("p3_stale_information_report.csv", staleRows.join("\n"), "utf8");

  const backlogCsvRows = [
    "backlogId,recruitmentId,postId,informationCategory,missingField,status,lastResearchDate,officialSourceUrl,reason,resolutionNotes",
  ];
  for (const b of finalBacklog) {
    backlogCsvRows.push(
      [
        b.id,
        b.recruitmentId,
        b.postId ?? "",
        b.informationCategory,
        b.missingField,
        b.status,
        b.lastResearchDate.toISOString().slice(0, 10),
        b.officialSourceUrl ?? "",
        b.reason,
        b.resolutionNotes ?? "",
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  fs.writeFileSync("p3_research_backlog_status.csv", backlogCsvRows.join("\n"), "utf8");

  const after = {
    officialSources: finalSources.length,
    verifiedSources: finalSources.filter((s) => s.status === "VERIFIED").length,
    unverifiedSources: finalSources.filter((s) => s.status !== "VERIFIED").length,
    fieldProvenance: finalProvenance.length,
    verifiedProvenance: finalProvenance.filter((p) => p.verificationStatus === "VERIFIED").length,
    pendingResearchProvenance: finalProvenance.filter(
      (p) => p.verificationStatus === "PENDING_RESEARCH"
    ).length,
    conflicts: conflictRows.length - 1,
    staleOrReviewDue: staleRows.length - 1,
    fieldProvenanceHistory: await prisma.fieldProvenanceHistory.count(),
    researchBacklogItems: finalBacklog.length,
  };

  const reconciliation = {
    executedAt: new Date().toISOString(),
    before,
    after,
    importedBacklogCount: importedBacklog,
  };
  fs.writeFileSync("p3_source_reconciliation.json", JSON.stringify(reconciliation, null, 2), "utf8");
  console.log("P3_RECONCILIATION:", JSON.stringify(reconciliation, null, 2));
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
