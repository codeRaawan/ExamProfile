import "dotenv/config";
import { isOfficialGovernmentUrl } from "../src/lib/monitoringEngine";
import { getPrismaClient } from "../src/lib/db/prisma";

interface CandidateSource {
  sourceKey: string;
  originTable: "MonitoredOfficialSource" | "OfficialSource" | "Organization";
  label: string;
  url: string;
  organizationId: string;
  organizationShortName: string;
  examinationId?: string;
  recruitmentId?: string;
  recruitmentSlug?: string;
  recruitmentTitle?: string;
}

interface SourceCheckOutcome {
  source: CandidateSource;
  status: "OK" | "FAILED" | "SKIPPED_UNTRUSTED";
  httpStatus: number | null;
  pageTitle: string | null;
  noticeSnippets: string[];
  errorMessage?: string;
}

const NOTICE_KEYWORDS = [
  "corrigendum",
  "vacanc",
  "admit card",
  "result",
  "answer key",
  "cut off",
  "cutoff",
  "exam date",
  "schedule",
  "last date",
  "extended",
  "notification",
  "advt",
  "cen ",
];

function extractNoticeSnippets(html: string): { pageTitle: string; snippets: string[] } {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const pageTitle = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 140) : "Official Public Page";

  const snippets: string[] = [];
  const anchorRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null && snippets.length < 15) {
    const cleanText = match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (cleanText.length < 18 || cleanText.length > 220) continue;
    const lower = cleanText.toLowerCase();
    if (NOTICE_KEYWORDS.some((kw) => lower.includes(kw))) {
      if (!snippets.includes(cleanText)) {
        snippets.push(cleanText);
      }
    }
  }
  return { pageTitle, snippets: snippets.slice(0, 5) };
}

async function main() {
  const args = process.argv.slice(2);
  const modeArg = args.find((a) => a.startsWith("--mode="))?.split("=")[1] ?? "read-only";
  const isReadOnly = modeArg !== "apply";

  const prisma = getPrismaClient();
  const startedAt = new Date().toISOString();

  // 1. Load active organizations, active/non-historical recruitments, monitored sources, and official sources
  const [monitoredSources, officialSources, organizations, recruitments] = await Promise.all([
    prisma.monitoredOfficialSource.findMany({
      where: { enabled: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.officialSource.findMany({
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
    }),
    prisma.organization.findMany({
      where: { isActive: true, isArchived: false },
      include: {
        examinations: {
          where: { isActive: true, isArchived: false },
          include: {
            recruitments: {
              where: { status: { in: ["ACTIVE", "UPCOMING", "RESULT_ANNOUNCED"] } },
              orderBy: { year: "desc" },
            },
          },
        },
      },
      orderBy: { shortName: "asc" },
    }),
    prisma.recruitment.findMany({
      where: { status: { in: ["ACTIVE", "UPCOMING", "RESULT_ANNOUNCED"] } },
      include: {
        examination: { include: { organization: true } },
        profileConfig: { select: { id: true, workflowStatus: true, publishedVersionId: true } },
      },
    }),
  ]);

  // 2. Deduplicate official public URLs by normalized URL
  const sourceMap = new Map<string, CandidateSource>();

  for (const ms of monitoredSources) {
    const norm = ms.url.trim().replace(/\/+$/, "").toLowerCase();
    const rec = recruitments.find((r) => r.id === ms.recruitmentId);
    if (!sourceMap.has(norm)) {
      sourceMap.set(norm, {
        sourceKey: norm,
        originTable: "MonitoredOfficialSource",
        label: ms.label,
        url: ms.url.trim(),
        organizationId: ms.organizationId,
        organizationShortName: rec?.examination.organization.shortName ?? "ORG",
        examinationId: rec?.examinationId,
        recruitmentId: ms.recruitmentId,
        recruitmentSlug: rec?.slug,
        recruitmentTitle: rec?.title,
      });
    }
  }

  for (const os of officialSources) {
    if (os.recruitment.status === "CLOSED") continue; // Do not modify/scan historical closed cycles
    const norm = os.url.trim().replace(/\/+$/, "").toLowerCase();
    if (!sourceMap.has(norm)) {
      sourceMap.set(norm, {
        sourceKey: norm,
        originTable: "OfficialSource",
        label: `${os.recruitment.examination.organization.shortName} Official Portal`,
        url: os.url.trim(),
        organizationId: os.recruitment.examination.organizationId,
        organizationShortName: os.recruitment.examination.organization.shortName,
        examinationId: os.recruitment.examinationId,
        recruitmentId: os.recruitmentId,
        recruitmentSlug: os.recruitment.slug,
        recruitmentTitle: os.recruitment.title,
      });
    }
  }

  for (const org of organizations) {
    const portal = (org.portalUrl || org.officialSourceUrl || org.website || "").trim();
    if (!portal) continue;
    const norm = portal.replace(/\/+$/, "").toLowerCase();
    const primaryExam = org.examinations[0];
    const primaryRec = primaryExam?.recruitments[0];
    if (!sourceMap.has(norm)) {
      sourceMap.set(norm, {
        sourceKey: norm,
        originTable: "Organization",
        label: `${org.shortName} Recruitment Portal`,
        url: portal,
        organizationId: org.id,
        organizationShortName: org.shortName,
        examinationId: primaryExam?.id,
        recruitmentId: primaryRec?.id,
        recruitmentSlug: primaryRec?.slug,
        recruitmentTitle: primaryRec?.title,
      });
    }
  }

  const candidateSources = Array.from(sourceMap.values());
  const outcomes: SourceCheckOutcome[] = [];

  // 3. Safely fetch public HTML pages (no PDF extraction, no OCR, no auth/CAPTCHA bypass)
  for (const src of candidateSources) {
    const urlCheck = isOfficialGovernmentUrl(src.url);
    if (!urlCheck.valid) {
      outcomes.push({
        source: src,
        status: "SKIPPED_UNTRUSTED",
        httpStatus: null,
        pageTitle: null,
        noticeSnippets: [],
        errorMessage: urlCheck.reason,
      });
      continue;
    }

    try {
      const res = await fetch(src.url, {
        method: "GET",
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": "ExamProfile-OfficialPublicMonitor/1.0",
          Accept: "text/html,application/xhtml+xml,application/xml",
        },
      });

      if (!res.ok) {
        outcomes.push({
          source: src,
          status: "FAILED",
          httpStatus: res.status,
          pageTitle: null,
          noticeSnippets: [],
          errorMessage: `HTTP ${res.status} ${res.statusText}`,
        });
        continue;
      }

      const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
      if (contentType.includes("application/pdf")) {
        outcomes.push({
          source: src,
          status: "FAILED",
          httpStatus: res.status,
          pageTitle: null,
          noticeSnippets: [],
          errorMessage: "Skipped PDF content (PDF extraction/OCR disabled by policy).",
        });
        continue;
      }

      const html = await res.text();
      const { pageTitle, snippets } = extractNoticeSnippets(html);
      outcomes.push({
        source: src,
        status: "OK",
        httpStatus: res.status,
        pageTitle,
        noticeSnippets: snippets,
      });
    } catch (err) {
      outcomes.push({
        source: src,
        status: "FAILED",
        httpStatus: null,
        pageTitle: null,
        noticeSnippets: [],
        errorMessage: err instanceof Error ? err.message : "Network/timeout error",
      });
    }
  }

  const okSources = outcomes.filter((o) => o.status === "OK");
  const failedSources = outcomes.filter((o) => o.status !== "OK");
  const matchedProfiles = recruitments.filter((r) => r.profileConfig?.workflowStatus === "PUBLISHED");

  const report = {
    mode: isReadOnly ? "READ_ONLY_TEST_RUN" : "APPLY",
    startedAt,
    completedAt: new Date().toISOString(),
    databaseWritesPerformed: 0,
    summary: {
      sourcesChecked: outcomes.length,
      sourcesSucceeded: okSources.length,
      sourcesFailed: failedSources.length,
      newNotificationsDetected: okSources.reduce((acc, o) => acc + o.noticeSnippets.length, 0),
      changesDetected: 0,
      existingProfilesMatched: matchedProfiles.length,
      updateProposalsCreated: 0,
      updatesPublished: 0,
      changesRequiringAdminApproval: 0,
    },
    sourcesCheckedDetail: okSources.map((o) => ({
      organization: o.source.organizationShortName,
      label: o.source.label,
      url: o.source.url,
      httpStatus: o.httpStatus,
      pageTitle: o.pageTitle,
      noticeSnippetsFound: o.noticeSnippets,
    })),
    sourcesFailedDetail: failedSources.map((o) => ({
      organization: o.source.organizationShortName,
      label: o.source.label,
      url: o.source.url,
      httpStatus: o.httpStatus,
      error: o.errorMessage,
    })),
  };

  console.log(JSON.stringify(report, null, 2));
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await getPrismaClient().$disconnect();
  process.exit(1);
});
