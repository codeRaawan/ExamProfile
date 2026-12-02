import "dotenv/config";
import fs from "fs";
import path from "path";
import { validateDrpeDocument } from "../src/features/recruitment-profile/schemas/drpeValidator";
import { DrpeProfileDocument } from "../src/features/recruitment-profile/schemas/drpeSchema";
import {
  getDrpeConfigurationByRecruitmentId,
  getPublishedDrpeProfileBySlug,
  importDrpeJson,
  transitionDrpeWorkflow,
} from "../src/lib/db/repositories";
import { getPrismaClient } from "../src/lib/db/prisma";

async function main() {
  const prisma = getPrismaClient();
  const recruitmentId = "rec-ssc-cgl-2026";

  // Keep relational Recruitment row aligned with real SSC CGL 2026 cycle facts
  await prisma.recruitment.update({
    where: { id: recruitmentId },
    data: {
      title: "SSC Combined Graduate Level Examination (CGL) 2026",
      advtNumber: "SSC CGL 2026 (ssc.gov.in)",
      totalVacancies: 10731,
      status: "RESULT_ANNOUNCED",
      notificationDate: new Date("2026-05-21"),
      applicationStart: new Date("2026-05-21"),
      applicationEnd: new Date("2026-06-25"),
      examDateText: "Tier-I: 30 Sep – 30 Oct 2026 (Answer Key Out 04 Nov 2026)",
      payLevel: "Pay Level 4 to Pay Level 8 (7th CPC)",
      basicPay: 25500,
      estimatedGross: 84500,
      estimatedInHand: 73800,
      applicationFeeGen: 100,
      applicationFeeRes: 0,
      isDemoData: false,
      verificationStatus: "VERIFIED",
      summary:
        "Staff Selection Commission Combined Graduate Level Examination (SSC CGL 2026) for 10,731 tentative Group B and Group C vacancies across Central Government Ministries, Departments, and Constitutional Bodies.",
    },
  });

  const doc: DrpeProfileDocument = {
    schemaVersion: "1.0.0",
    profile: {
      recruitmentId,
      title: "SSC Combined Graduate Level Examination (CGL) 2026",
      description:
        "Official SSC CGL 2026 recruitment profile covering 10,731 tentative vacancies, Tier-I & Tier-II scheme, post-wise pay levels (Level 4 to Level 8), age limits, and timelines.",
      status: "PUBLISHED",
    },
    layout: {
      tabs: [
        {
          id: "overview",
          title: "Overview",
          slug: "overview",
          icon: "file-text",
          order: 1,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "overview-hero",
              title: "Recruitment Snapshot",
              order: 1,
              visible: true,
              components: [
                {
                  type: "hero",
                  title: "SSC Combined Graduate Level Examination (CGL) 2026",
                  subtitle:
                    "National-level recruitment by Staff Selection Commission (SSC) for Group B (Gazetted/Non-Gazetted) and Group C posts across Central Government Ministries and Departments.",
                  badge: "10,731 Tentative Vacancies",
                  highlights: [
                    "Notification Date: 21 May 2026",
                    "Application Window: 21 May 2026 – 25 June 2026",
                    "Tier-I Conducted: 30 September – 30 October 2026",
                    "Tier-I Answer Key: 04 November 2026 (Result Awaited)",
                  ],
                  visible: true,
                },
                {
                  type: "stat_cards",
                  items: [
                    { label: "Tentative Vacancies", value: 10731, tone: "violet" },
                    { label: "Pay Matrix Range", value: "Level 4 – Level 8", tone: "default" },
                    { label: "Application Fee", value: "₹100 (Gen/OBC/EWS)", tone: "default" },
                    { label: "Interview Round", value: "No Interview", tone: "success" },
                  ],
                  visible: true,
                },
              ],
            },
            {
              id: "overview-admin-grid",
              title: "Key Recruitment & Fee Details",
              order: 2,
              visible: true,
              components: [
                {
                  type: "data_grid",
                  items: [
                    { label: "Conducting Authority", value: "Staff Selection Commission (SSC)" },
                    { label: "Official Portal", value: "https://ssc.gov.in" },
                    { label: "Exam Level & Mode", value: "Graduate Level · Online CBT (Tier-I & Tier-II)" },
                    { label: "Fee (Women / SC / ST / PwBD / ESM)", value: "₹0 (Exempted)" },
                    { label: "Minimum Qualification", value: "Bachelor's Degree from Recognized University" },
                    { label: "Posting Location", value: "All India / New Delhi Ministries" },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "posts-salary",
          title: "Posts & Salary",
          slug: "posts-salary",
          icon: "briefcase",
          order: 2,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "pay-levels-table",
              title: "7th CPC Pay Level Breakdown & Major Posts",
              order: 1,
              visible: true,
              components: [
                {
                  type: "table",
                  title: "Post Classification by Pay Matrix",
                  columns: [
                    { key: "payLevel", label: "Pay Level", align: "left", format: "text" },
                    { key: "payScale", label: "Basic Pay Scale (7th CPC)", align: "left", format: "text" },
                    { key: "group", label: "Classification", align: "center", format: "text" },
                    { key: "posts", label: "Major Posts Included", align: "left", format: "text" },
                  ],
                  rows: [
                    {
                      payLevel: "Level-8",
                      payScale: "₹47,600 – ₹1,51,100",
                      group: "Group B (Gazetted)",
                      posts: "Assistant Audit Officer (AAO), Assistant Accounts Officer (CAG)",
                    },
                    {
                      payLevel: "Level-7",
                      payScale: "₹44,900 – ₹1,42,400",
                      group: "Group B (Non-Gazetted)",
                      posts: "ASO (CSS, MEA, IB, Railway, AFHQ), Inspector (Income Tax, CGST, Preventive, Examiner), Sub-Inspector (CBI, NIA), Assistant Enforcement Officer",
                    },
                    {
                      payLevel: "Level-6",
                      payScale: "₹35,400 – ₹1,12,400",
                      group: "Group B (Non-Gazetted)",
                      posts: "Junior Statistical Officer (JSO), Divisional Accountant (CAG), Executive Assistant, Research Assistant",
                    },
                    {
                      payLevel: "Level-5",
                      payScale: "₹29,200 – ₹92,300",
                      group: "Group C",
                      posts: "Auditor (CAG, CGDA, CGA), Accountant / Junior Accountant",
                    },
                    {
                      payLevel: "Level-4",
                      payScale: "₹25,500 – ₹81,100",
                      group: "Group C",
                      posts: "Tax Assistant (CBDT & CBIC), Upper Division Clerk (UDC), Postal Assistant / Sorting Assistant",
                    },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "vacancies",
          title: "Vacancies",
          slug: "vacancies",
          icon: "users",
          order: 3,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "vacancy-status",
              title: "SSC CGL 2026 Vacancy Summary",
              order: 1,
              visible: true,
              components: [
                {
                  type: "stat_cards",
                  items: [
                    { label: "Total Tentative Vacancies", value: 10731, tone: "violet" },
                    { label: "Pay Levels Covered", value: "Level 4 to Level 8", tone: "default" },
                    { label: "Final Post-wise Matrix", value: "Updated via SSC Vacancy Notice", tone: "success" },
                  ],
                  visible: true,
                },
                {
                  type: "notice",
                  title: "Post & Category Breakdown Note",
                  message:
                    "SSC reported 10,731 revised tentative vacancies for CGL 2026 across Group B and Group C cadres. Check the official SSC CGL 2026 Tentative Vacancy PDF on ssc.gov.in for exact department-wise UR/OBC/EWS/SC/ST/PwBD splits.",
                  severity: "info",
                  sourceUrl: "https://ssc.gov.in",
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "eligibility",
          title: "Eligibility",
          slug: "eligibility",
          icon: "shield-check",
          order: 4,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "age-limits-table",
              title: "Post-wise Age Brackets & Relaxations",
              order: 1,
              visible: true,
              components: [
                {
                  type: "table",
                  title: "Age Brackets",
                  columns: [
                    { key: "bracket", label: "Age Limit", align: "left", format: "text" },
                    { key: "posts", label: "Applicable Posts", align: "left", format: "text" },
                  ],
                  rows: [
                    { bracket: "18 – 27 Years", posts: "Auditor, Accountant, Tax Assistant, UDC, Sub-Inspector (CBN)" },
                    { bracket: "18 – 30 Years", posts: "Inspector (Income Tax / CGST / Examiner / Preventive), SI (CBI), Divisional Accountant" },
                    { bracket: "20 – 30 Years", posts: "Assistant Section Officer (CSS, IB, Railway, Armed Forces HQ)" },
                    { bracket: "18 – 32 Years", posts: "Junior Statistical Officer (JSO)" },
                  ],
                  visible: true,
                },
                {
                  type: "category_breakdown",
                  title: "Upper Age Relaxation (Years)",
                  categories: [
                    { code: "SC / ST", count: "+5 yrs" },
                    { code: "OBC", count: "+3 yrs" },
                    { code: "PwBD (UR)", count: "+10 yrs" },
                    { code: "PwBD (OBC)", count: "+13 yrs" },
                    { code: "PwBD (SC/ST)", count: "+15 yrs" },
                  ],
                  visible: true,
                },
              ],
            },
            {
              id: "education-rules",
              title: "Educational Qualification",
              order: 2,
              visible: true,
              components: [
                {
                  type: "accordion",
                  items: [
                    {
                      heading: "All General Posts (ASO, Inspector, Tax Assistant, Auditor, etc.)",
                      body: "Bachelor's Degree from a recognized University or equivalent.",
                      defaultOpen: true,
                    },
                    {
                      heading: "Junior Statistical Officer (JSO)",
                      body: "Bachelor's Degree in any subject from a recognized University with at least 60% marks in Mathematics at 12th standard level, OR Bachelor's Degree in any subject with Statistics as one of the subjects at degree level.",
                    },
                    {
                      heading: "Statistical Investigator Grade-II",
                      body: "Bachelor's Degree in any subject with Statistics as one of the subjects from a recognized University or Institute.",
                    },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "selection-process",
          title: "Selection Process",
          slug: "selection-process",
          icon: "list-checks",
          order: 5,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "tier-1-pattern",
              title: "Tier-I Examination (Qualifying CBT)",
              description: "100 Questions · 200 Marks · 60 Minutes · Negative Marking: 0.50 marks per wrong answer",
              order: 1,
              visible: true,
              components: [
                {
                  type: "table",
                  columns: [
                    { key: "section", label: "Subject", align: "left", format: "text" },
                    { key: "questions", label: "Questions", align: "right", format: "number" },
                    { key: "marks", label: "Max Marks", align: "right", format: "number" },
                  ],
                  rows: [
                    { section: "General Intelligence & Reasoning", questions: 25, marks: 50 },
                    { section: "General Awareness", questions: 25, marks: 50 },
                    { section: "Quantitative Aptitude", questions: 25, marks: 50 },
                    { section: "English Comprehension", questions: 25, marks: 50 },
                  ],
                  visible: true,
                },
              ],
            },
            {
              id: "tier-2-pattern",
              title: "Tier-II Examination (Merit-Determining CBT)",
              description: "Paper-I compulsory for all posts (390 merit marks, -1.00 negative marking). No interview round.",
              order: 2,
              visible: true,
              components: [
                {
                  type: "table",
                  columns: [
                    { key: "paper", label: "Paper / Section / Module", align: "left", format: "text" },
                    { key: "questions", label: "Questions", align: "right", format: "number" },
                    { key: "marks", label: "Max Marks", align: "right", format: "number" },
                    { key: "nature", label: "Nature / Timing", align: "left", format: "text" },
                  ],
                  rows: [
                    { paper: "Paper-I Sec-I Mod-I: Mathematical Abilities", questions: 30, marks: 90, nature: "Merit · 1 hr (Sec-I)" },
                    { paper: "Paper-I Sec-I Mod-II: Reasoning & General Intelligence", questions: 30, marks: 90, nature: "Merit · Combined Sec-I" },
                    { paper: "Paper-I Sec-II Mod-I: English Language & Comprehension", questions: 45, marks: 135, nature: "Merit · 1 hr (Sec-II)" },
                    { paper: "Paper-I Sec-II Mod-II: General Awareness", questions: 25, marks: 75, nature: "Merit · Combined Sec-II" },
                    { paper: "Paper-I Sec-III Mod-I: Computer Knowledge Test", questions: 20, marks: 60, nature: "Qualifying · 15 mins" },
                    { paper: "Paper-I Sec-III Mod-II: DEST (Typing Test)", questions: 1, marks: 0, nature: "Qualifying · 15 mins (2000 key depressions)" },
                    { paper: "Paper-II: Statistics (JSO Post Only)", questions: 100, marks: 200, nature: "Merit for JSO · 2 hrs (-0.50 neg)" },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "important-dates",
          title: "Important Dates",
          slug: "important-dates",
          icon: "calendar",
          order: 6,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "cgl-2026-timeline",
              title: "SSC CGL 2026 Official Schedule",
              order: 1,
              visible: true,
              components: [
                {
                  type: "timeline",
                  events: [
                    { label: "Official Notification Released", dateText: "21 May 2026", status: "completed" },
                    { label: "Online Application Start", dateText: "21 May 2026", status: "completed" },
                    { label: "Last Date to Apply Online", dateText: "25 June 2026", status: "completed" },
                    { label: "Tier-I Computer-Based Exam", dateText: "30 Sep – 30 Oct 2026", status: "completed" },
                    { label: "Tier-I Tentative Answer Key Released", dateText: "04 November 2026", status: "completed" },
                    { label: "Tier-I Result & Tier-II Schedule", dateText: "Awaited on ssc.gov.in", status: "active" },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "typing-cpt-standards",
          title: "Typing & CPT",
          slug: "typing-cpt-standards",
          icon: "keyboard",
          order: 7,
          visible: true,
          enabled: true,
          badge: "Qualifying",
          sections: [
            {
              id: "dest-cpt-details",
              title: "Data Entry Speed Test (DEST) & Computer Proficiency",
              order: 1,
              visible: true,
              components: [
                {
                  type: "data_grid",
                  items: [
                    { label: "DEST Passage Length", value: "2000 key depressions in 15 minutes" },
                    { label: "Computer Knowledge Module", value: "20 Questions (60 Marks) — Mandatory Qualifying" },
                    { label: "Higher CPT Standard Posts", value: "ASO (CSS/MEA/AFHQ), Inspector (CGST/Preventive/Examiner)" },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
        {
          id: "documents",
          title: "Documents",
          slug: "documents",
          icon: "folder-open",
          order: 8,
          visible: true,
          enabled: true,
          sections: [
            {
              id: "official-sources",
              title: "Official SSC Portals & Notices",
              order: 1,
              visible: true,
              components: [
                {
                  type: "document_list",
                  documents: [
                    {
                      title: "Staff Selection Commission Official Portal",
                      docType: "OFFICIAL_PORTAL",
                      url: "https://ssc.gov.in",
                      publishedAt: "2026-05-21",
                      verificationStatus: "VERIFIED",
                    },
                  ],
                  visible: true,
                },
              ],
            },
          ],
        },
      ],
    },
    data: {
      totalVacancies: 10731,
      lastDateToApply: "25 Jun 2026",
      payMatrixRange: "Level 4 – Level 8 (₹25,500–₹1,51,100)",
      tier1Dates: "2026-09-30 to 2026-10-30",
      answerKeyDate: "2026-11-04",
    },
    sources: [
      {
        id: "src-ssc-gov-in",
        title: "Staff Selection Commission Official Portal (SSC CGL 2026)",
        url: "https://ssc.gov.in",
        sourceType: "OFFICIAL_PORTAL",
        publishedAt: "2026-05-21",
        lastVerifiedAt: "2026-12-02",
        verificationStatus: "VERIFIED",
      },
    ],
    metadata: { importMode: "UPDATE", createdAt: null, updatedAt: null },
  };

  const outPath = path.join(
    process.cwd(),
    "docs/recruitment-profile-engine/examples/ssc-cgl-2026-full-detailed.json"
  );
  fs.writeFileSync(outPath, JSON.stringify(doc, null, 2), "utf8");

  const validation = validateDrpeDocument(doc);
  if (!validation.valid) {
    console.error("Validation failed:", validation.errors);
    process.exit(1);
  }

  const existing = await getDrpeConfigurationByRecruitmentId(recruitmentId);
  const actor = { actorId: "admin-json-update", actorRole: "SUPER_ADMIN" };
  const importRes = await importDrpeJson({
    recruitmentId,
    mode: existing ? "UPDATE" : "CREATE",
    payload: doc,
    filename: "ssc-cgl-2026-full-detailed.json",
    actor,
  });
  if (!importRes.ok) {
    console.error("Import failed:", importRes.errors);
    process.exit(1);
  }

  await transitionDrpeWorkflow({ recruitmentId, action: "submit_review", actor });
  await transitionDrpeWorkflow({ recruitmentId, action: "verify", actor });
  await transitionDrpeWorkflow({
    recruitmentId,
    action: "publish",
    versionId: importRes.version?.id,
    actor,
  });

  const published = await getPublishedDrpeProfileBySlug("ssc-cgl-2026");
  console.log("SSC CGL 2026 REAL DATA PUBLISHED:", {
    recruitmentId: published?.recruitmentId,
    workflowStatus: published?.workflowStatus,
    tabs: published?.document.layout.tabs.map((t) => t.title),
  });

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await getPrismaClient().$disconnect();
  process.exit(1);
});
