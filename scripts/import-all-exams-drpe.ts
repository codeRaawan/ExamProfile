import "dotenv/config";
import { RecruitmentStatus } from "@prisma/client";
import { validateDrpeDocument } from "../src/features/recruitment-profile/schemas/drpeValidator";
import {
  DrpeProfileDocument,
  DrpeTab,
} from "../src/features/recruitment-profile/schemas/drpeSchema";
import {
  getDrpeConfigurationByRecruitmentId,
  importDrpeJson,
  transitionDrpeWorkflow,
} from "../src/lib/db/repositories";
import { getPrismaClient } from "../src/lib/db/prisma";

interface ExamSeedSpec {
  recruitmentId: string;
  slug: string;
  title: string;
  advtNumber: string;
  totalVacancies: number;
  vacancyDisplay: string;
  status: RecruitmentStatus;
  notificationDate: string | null;
  applicationStart: string | null;
  applicationEnd: string | null;
  lastDateToApplyDisplay: string;
  examDateText: string;
  payLevel: string;
  payMatrixRange: string;
  basicPay: number;
  estimatedGross: number;
  estimatedInHand: number;
  applicationFeeGen: number;
  applicationFeeRes: number;
  summary: string;
  portalUrl: string;
  portalName: string;
  authority: string;
  examMode: string;
  qualification: string;
  highlights: string[];
  statCards: { label: string; value: string | number; tone: "violet" | "default" | "success" | "warning" }[];
  extraTabs: DrpeTab[];
  data: Record<string, unknown>;
}

function makeTab(
  id: string,
  title: string,
  icon: DrpeTab["icon"],
  order: number,
  sections: DrpeTab["sections"]
): DrpeTab {
  return {
    id,
    title,
    slug: id,
    icon,
    order,
    visible: true,
    enabled: true,
    sections,
  };
}

const EXAMS: ExamSeedSpec[] = [
  {
    recruitmentId: "rec-ssc-chsl-2026",
    slug: "ssc-chsl-2026",
    title: "SSC Combined Higher Secondary Level (CHSL) 2026",
    advtNumber: "SSC CHSL 2026 (ssc.gov.in)",
    totalVacancies: 2536,
    vacancyDisplay: "2,536 Tentative Vacancies",
    status: "ACTIVE",
    notificationDate: "2026-09-07",
    applicationStart: "2026-09-07",
    applicationEnd: "2026-10-07",
    lastDateToApplyDisplay: "07 Oct 2026",
    examDateText: "Tier-I CBE: 03 Dec – 31 Dec 2026",
    payLevel: "Pay Level 2 to Pay Level 5 (7th CPC)",
    payMatrixRange: "Level 2 – Level 5 (₹19,900–₹92,300)",
    basicPay: 19900,
    estimatedGross: 42500,
    estimatedInHand: 36800,
    applicationFeeGen: 100,
    applicationFeeRes: 0,
    summary:
      "Staff Selection Commission Combined Higher Secondary (10+2) Level Examination 2026 for 2,536 tentative vacancies of LDC, JSA, and DEO across Central Ministries.",
    portalUrl: "https://ssc.gov.in",
    portalName: "Staff Selection Commission Official Portal",
    authority: "Staff Selection Commission (SSC)",
    examMode: "10+2 Level · Online CBE (Tier-I & Tier-II + Skill/Typing Test)",
    qualification: "12th Standard (Intermediate) Pass from Recognized Board",
    highlights: [
      "Notification Date: 07 September 2026",
      "Application Window: 07 Sep 2026 – 07 Oct 2026",
      "Tentative Vacancies: 2,536 (LDC / JSA / DEO)",
      "Tier-I CBE Schedule: 03 December – 31 December 2026",
    ],
    statCards: [
      { label: "Tentative Vacancies", value: 2536, tone: "violet" },
      { label: "Pay Matrix Range", value: "Level 2 – Level 5", tone: "default" },
      { label: "Application Fee", value: "₹100 (Gen/OBC/EWS)", tone: "default" },
      { label: "Tier-I Exam", value: "03–31 Dec 2026", tone: "success" },
    ],
    data: {
      totalVacancies: 2536,
      lastDateToApply: "07 Oct 2026",
      payMatrixRange: "Level 2 – Level 5 (₹19,900–₹92,300)",
      tier1Dates: "2026-12-03 to 2026-12-31",
    },
    extraTabs: [
      makeTab("posts-salary", "Posts & Pay", "briefcase", 2, [
        {
          id: "chsl-pay",
          title: "Post-wise 7th CPC Pay Structure",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "CHSL 2026 Posts & Pay Matrix",
              columns: [
                { key: "post", label: "Post Name", align: "left", format: "text" },
                { key: "level", label: "Pay Level", align: "center", format: "text" },
                { key: "scale", label: "Pay Scale (7th CPC)", align: "left", format: "text" },
              ],
              rows: [
                { post: "Lower Division Clerk (LDC) / Junior Secretariat Assistant (JSA)", level: "Level-2", scale: "₹19,900 – ₹63,200" },
                { post: "Data Entry Operator (DEO)", level: "Level-4", scale: "₹25,500 – ₹81,100" },
                { post: "Data Entry Operator (Grade 'A')", level: "Level-5", scale: "₹29,200 – ₹92,300" },
              ],
              visible: true,
            },
          ],
        },
      ]),
      makeTab("eligibility", "Eligibility", "award", 3, [
        {
          id: "chsl-elig",
          title: "Age Limit & Educational Qualification",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Age Limit (General)", value: "18 to 27 Years" },
                { label: "SC / ST Relaxation", value: "+5 Years" },
                { label: "OBC Relaxation", value: "+3 Years" },
                { label: "LDC / JSA Qualification", value: "12th Standard / Equivalent Pass" },
                { label: "DEO (C&AG / Ministries)", value: "12th Pass in Science Stream with Mathematics" },
              ],
              visible: true,
            },
          ],
        },
      ]),
      makeTab("exam-pattern", "Exam Pattern", "layers", 4, [
        {
          id: "chsl-pattern",
          title: "Tier-I, Tier-II & Skill/Typing Test",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "Tier-I CBE Pattern (60 Minutes · 200 Marks)",
              columns: [
                { key: "subject", label: "Subject", align: "left", format: "text" },
                { key: "questions", label: "Questions", align: "center", format: "text" },
                { key: "marks", label: "Max Marks", align: "center", format: "text" },
              ],
              rows: [
                { subject: "English Language (Basic Knowledge)", questions: "25", marks: "50" },
                { subject: "General Intelligence", questions: "25", marks: "50" },
                { subject: "Quantitative Aptitude (Basic Arithmetic)", questions: "25", marks: "50" },
                { subject: "General Awareness", questions: "25", marks: "50" },
              ],
              visible: true,
            },
            {
              type: "notice",
              severity: "info",
              title: "Skill / Typing Test (Qualifying)",
              message: "DEO requires 8,000 key depressions/hour (15,000 for Grade A/selected ministries). LDC/JSA requires 35 wpm in English or 30 wpm in Hindi.",
              visible: true,
            },
          ],
        },
      ]),
      makeTab("dates", "Important Dates", "calendar", 5, [
        {
          id: "chsl-dates",
          title: "SSC CHSL 2026 Official Schedule",
          order: 1,
          visible: true,
          components: [
            {
              type: "timeline",
              events: [
                { label: "Official Notification & Online Form Start", dateText: "07 Sep 2026", status: "completed" },
                { label: "Last Date to Apply Online", dateText: "07 Oct 2026", status: "completed" },
                { label: "Tier-I Computer Based Examination", dateText: "03–31 Dec 2026", status: "active" },
                { label: "Tier-II & Skill/Typing Test", dateText: "2027 (TBA)", status: "upcoming" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-ssc-gd-2026",
    slug: "ssc-gd-constable-2026",
    title: "SSC GD Constable (CAPFs, SSF & Assam Rifles) 2026",
    advtNumber: "SSC GD Constable 2026 (ssc.gov.in)",
    totalVacancies: 25487,
    vacancyDisplay: "25,487 Official Vacancies",
    status: "ACTIVE",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Closed (PET/PST Stage)",
    examDateText: "PET / PST Ongoing through Late 2026 (after CBE)",
    payLevel: "Pay Level 3 (₹21,700–₹69,100)",
    payMatrixRange: "Level 3 (₹21,700–₹69,100)",
    basicPay: 21700,
    estimatedGross: 38500,
    estimatedInHand: 33500,
    applicationFeeGen: 100,
    applicationFeeRes: 0,
    summary:
      "SSC Constable (GD) in CAPFs (BSF, CISF, CRPF, SSB, ITBP, AR), SSF and NCB for 25,487 vacancies. Physical Efficiency & Standard Tests (PET/PST) running through late 2026.",
    portalUrl: "https://ssc.gov.in",
    portalName: "Staff Selection Commission Official Portal",
    authority: "Staff Selection Commission (SSC) & CAPFs",
    examMode: "10th Pass · CBE + PET/PST + Medical (DME)",
    qualification: "Matriculation / 10th Class Pass from Recognized Board",
    highlights: [
      "Total Official Vacancies: 25,487 Posts",
      "Forces: BSF, CISF, CRPF, SSB, ITBP, Assam Rifles, SSF",
      "Current Stage: PET / PST Running Through Late 2026",
      "Pay Scale: Level-3 (₹21,700 – ₹69,100)",
    ],
    statCards: [
      { label: "Total Vacancies", value: 25487, tone: "violet" },
      { label: "Pay Scale", value: "Level 3 (₹21,700+)", tone: "default" },
      { label: "Current Stage", value: "PET / PST 2026", tone: "success" },
      { label: "Qualification", value: "10th Pass", tone: "default" },
    ],
    data: {
      totalVacancies: 25487,
      lastDateToApply: "Closed (PET/PST Stage)",
      payMatrixRange: "Level 3 (₹21,700–₹69,100)",
    },
    extraTabs: [
      makeTab("selection-cbe", "CBE & Selection", "layers", 2, [
        {
          id: "gd-cbe",
          title: "4-Stage Selection Process & CBE Pattern",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "Computer Based Examination (60 Minutes · 160 Marks)",
              columns: [
                { key: "part", label: "Section", align: "left", format: "text" },
                { key: "q", label: "Questions", align: "center", format: "text" },
                { key: "m", label: "Marks", align: "center", format: "text" },
              ],
              rows: [
                { part: "General Intelligence & Reasoning", q: "20", m: "40" },
                { part: "General Knowledge & General Awareness", q: "20", m: "40" },
                { part: "Elementary Mathematics", q: "20", m: "40" },
                { part: "English / Hindi", q: "20", m: "40" },
              ],
              visible: true,
            },
          ],
        },
      ]),
      makeTab("physical-standards", "Physical (PET/PST)", "shield-check", 3, [
        {
          id: "gd-pet",
          title: "Physical Efficiency & Standard Test Benchmarks",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Male Race", value: "5 Km in 24 Minutes" },
                { label: "Female Race", value: "1.6 Km in 8.5 Minutes" },
                { label: "Male Height (Gen/OBC/SC)", value: "170 cm (Chest: 80–85 cm)" },
                { label: "Female Height (Gen/OBC/SC)", value: "157 cm" },
                { label: "Age Limit", value: "18 to 23 Years (plus category relaxations)" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-ssc-mts-2026",
    slug: "ssc-mts-2026",
    title: "SSC Multi-Tasking Staff (MTS) & Havaldar 2026",
    advtNumber: "SSC MTS 2026 (Notification Awaited)",
    totalVacancies: 0,
    vacancyDisplay: "Awaited (Prev. cycle: 8,859)",
    status: "UPCOMING",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Awaited (ssc.gov.in)",
    examDateText: "Schedule adjusted; official notification awaited on ssc.gov.in",
    payLevel: "Pay Level 1 (₹18,000–₹56,900)",
    payMatrixRange: "Level 1 (₹18,000–₹56,900)",
    basicPay: 18000,
    estimatedGross: 32000,
    estimatedInHand: 28000,
    applicationFeeGen: 100,
    applicationFeeRes: 0,
    summary:
      "SSC Multi-Tasking (Non-Technical) Staff and Havaldar (CBIC & CBN) 2026 cycle. Official 2026 notification schedule has been adjusted; candidates should track ssc.gov.in Notice Board (preceding 2025-26 cycle had 8,859 final vacancies).",
    portalUrl: "https://ssc.gov.in",
    portalName: "Staff Selection Commission Official Portal",
    authority: "Staff Selection Commission (SSC)",
    examMode: "10th Pass · Online CBE (Session I & II) + PET/PST (Havaldar only)",
    qualification: "Matriculation / 10th Class Pass from Recognized Board",
    highlights: [
      "2026 Notification Status: Schedule Adjusted / Awaited on ssc.gov.in",
      "Previous 2025-26 Cycle Reference: 8,859 Final Vacancies",
      "Pay Scale: Level-1 (₹18,000 – ₹56,900)",
      "No Negative Marking in Session-I (Maths & Reasoning)",
    ],
    statCards: [
      { label: "2026 Vacancies", value: "Awaited", tone: "warning" },
      { label: "Prev. Cycle Ref.", value: 8859, tone: "default" },
      { label: "Pay Matrix", value: "Level 1 (₹18,000+)", tone: "default" },
      { label: "Application Fee", value: "₹100 (Gen/OBC/EWS)", tone: "default" },
    ],
    data: {
      totalVacancies: 0,
      lastDateToApply: "Awaited (ssc.gov.in)",
      payMatrixRange: "Level 1 (₹18,000–₹56,900)",
    },
    extraTabs: [
      makeTab("exam-pattern", "Exam Pattern", "layers", 2, [
        {
          id: "mts-cbe",
          title: "CBE Structure (Session I & Session II)",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "Single-Sitting Two-Session CBE",
              columns: [
                { key: "session", label: "Session", align: "left", format: "text" },
                { key: "subjects", label: "Subjects", align: "left", format: "text" },
                { key: "marks", label: "Questions / Marks", align: "center", format: "text" },
                { key: "neg", label: "Negative Marking", align: "center", format: "text" },
              ],
              rows: [
                { session: "Session-I (45 Min)", subjects: "Numerical Ability & Reasoning", q: "40 Q / 120 Marks", marks: "40 Q / 120 Marks", neg: "No Negative Marking" },
                { session: "Session-II (45 Min)", subjects: "General Awareness & English", q: "50 Q / 150 Marks", marks: "50 Q / 150 Marks", neg: "-1 Mark per wrong answer" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-upsc-cse-2026",
    slug: "upsc-cse-2026",
    title: "UPSC Civil Services Examination (CSE) 2026",
    advtNumber: "Exam Notice No. 05/2026-CSP",
    totalVacancies: 933,
    vacancyDisplay: "933 Official Vacancies",
    status: "CLOSED",
    notificationDate: "2026-02-04",
    applicationStart: "2026-02-04",
    applicationEnd: "2026-02-24",
    lastDateToApplyDisplay: "24 Feb 2026 (Closed)",
    examDateText: "Prelims: 24 May 2026 | Mains: 21 Aug 2026",
    payLevel: "Pay Level 10 to Level 18 (7th CPC)",
    payMatrixRange: "Level 10 – Level 18 (₹56,100–₹2,50,000)",
    basicPay: 56100,
    estimatedGross: 112000,
    estimatedInHand: 96000,
    applicationFeeGen: 100,
    applicationFeeRes: 0,
    summary:
      "Union Public Service Commission Civil Services Examination (CSE) 2026 for 933 vacancies across IAS, IPS, IFS, IRS, and Group A/B Central Services.",
    portalUrl: "https://upsc.gov.in",
    portalName: "UPSC Official Portal",
    authority: "Union Public Service Commission (UPSC)",
    examMode: "3-Stage: Prelims (Objective) + Mains (Written 1750 Marks) + Interview (275 Marks)",
    qualification: "Bachelor's Degree from Recognized University",
    highlights: [
      "Official Notification: 04 February 2026",
      "Total Vacancies: 933 Posts (IAS, IPS, IFS, IRS & Central Services)",
      "Prelims Conducted: 24 May 2026",
      "Mains Examination: Commenced 21 August 2026",
    ],
    statCards: [
      { label: "Total Vacancies", value: 933, tone: "violet" },
      { label: "Entry Pay (Level 10)", value: "₹56,100 Basic", tone: "default" },
      { label: "Prelims Date", value: "24 May 2026", tone: "default" },
      { label: "Mains Date", value: "21 Aug 2026", tone: "success" },
    ],
    data: {
      totalVacancies: 933,
      lastDateToApply: "24 Feb 2026 (Closed)",
      payMatrixRange: "Level 10 – Level 18 (₹56,100–₹2,50,000)",
    },
    extraTabs: [
      makeTab("exam-pattern", "Prelims & Mains", "layers", 2, [
        {
          id: "cse-pattern",
          title: "3-Stage Examination Scheme (2,025 Merit Marks)",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "UPSC CSE Structure",
              columns: [
                { key: "stage", label: "Stage", align: "left", format: "text" },
                { key: "papers", label: "Papers", align: "left", format: "text" },
                { key: "marks", label: "Marks", align: "center", format: "text" },
              ],
              rows: [
                { stage: "Prelims (Screening)", papers: "GS Paper-I (200) + CSAT Paper-II (200, 33% Qualifying)", marks: "400" },
                { stage: "Mains (Written)", papers: "Essay (250) + GS I–IV (1000) + Optional I–II (500) + 2 Qualifying Language Papers", marks: "1,750" },
                { stage: "Personality Test", papers: "UPSC Board Interview", marks: "275" },
              ],
              visible: true,
            },
          ],
        },
      ]),
      makeTab("dates", "Important Dates", "calendar", 3, [
        {
          id: "cse-2026-dates",
          title: "CSE 2026 Official Timeline",
          order: 1,
          visible: true,
          components: [
            {
              type: "timeline",
              events: [
                { label: "Official Notification Released", dateText: "04 Feb 2026", status: "completed" },
                { label: "Civil Services Preliminary Examination", dateText: "24 May 2026", status: "completed" },
                { label: "Civil Services Mains Examination", dateText: "21 Aug 2026", status: "completed" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-upsc-cse-2027",
    slug: "upsc-cse-2027",
    title: "UPSC Civil Services Examination (CSE) 2027",
    advtNumber: "UPSC Annual Calendar 2027",
    totalVacancies: 0,
    vacancyDisplay: "To be notified (13 Jan 2027)",
    status: "UPCOMING",
    notificationDate: "2027-01-13",
    applicationStart: "2027-01-13",
    applicationEnd: "2027-02-02",
    lastDateToApplyDisplay: "02 Feb 2027",
    examDateText: "Prelims: 23 May 2027 | Mains: From 20 Aug 2027",
    payLevel: "Pay Level 10 to Level 18 (7th CPC)",
    payMatrixRange: "Level 10 – Level 18 (₹56,100–₹2,50,000)",
    basicPay: 56100,
    estimatedGross: 112000,
    estimatedInHand: 96000,
    applicationFeeGen: 100,
    applicationFeeRes: 0,
    summary:
      "Upcoming UPSC Civil Services Examination (CSE) 2027 as per official UPSC Annual Examination Calendar. Notification releases 13 January 2027; Prelims on 23 May 2027.",
    portalUrl: "https://upsc.gov.in",
    portalName: "UPSC Official Portal",
    authority: "Union Public Service Commission (UPSC)",
    examMode: "3-Stage: Prelims + Mains + Personality Test",
    qualification: "Bachelor's Degree from Recognized University",
    highlights: [
      "Notification Date: 13 January 2027",
      "Last Date to Apply: 02 February 2027",
      "Prelims Date: 23 May 2027",
      "Mains Commencement: 20 August 2027",
    ],
    statCards: [
      { label: "Vacancies", value: "Notify 13 Jan 2027", tone: "warning" },
      { label: "Notification", value: "13 Jan 2027", tone: "violet" },
      { label: "Prelims Date", value: "23 May 2027", tone: "success" },
      { label: "Mains Starts", value: "20 Aug 2027", tone: "default" },
    ],
    data: {
      totalVacancies: 0,
      lastDateToApply: "02 Feb 2027",
      payMatrixRange: "Level 10 – Level 18 (₹56,100–₹2,50,000)",
    },
    extraTabs: [
      makeTab("dates", "2027 Calendar", "calendar", 2, [
        {
          id: "cse-2027-cal",
          title: "Official UPSC 2027 Schedule",
          order: 1,
          visible: true,
          components: [
            {
              type: "timeline",
              events: [
                { label: "Notification & Online Application Opens", dateText: "13 Jan 2027", status: "upcoming" },
                { label: "Last Date for Online Application", dateText: "02 Feb 2027", status: "upcoming" },
                { label: "CSE Preliminary Examination 2027", dateText: "23 May 2027", status: "upcoming" },
                { label: "CSE Mains Examination Commences", dateText: "20 Aug 2027", status: "upcoming" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-upsc-cds-1-2027",
    slug: "upsc-cds-i-2027",
    title: "UPSC Combined Defence Services (CDS I) 2027",
    advtNumber: "UPSC CDS (I) 2027",
    totalVacancies: 0,
    vacancyDisplay: "Notifying 02 Dec 2026 (CDS II 2026: 451)",
    status: "ACTIVE",
    notificationDate: "2026-12-02",
    applicationStart: "2026-12-02",
    applicationEnd: "2026-12-22",
    lastDateToApplyDisplay: "22 Dec 2026",
    examDateText: "Written Exam: 11 April 2027",
    payLevel: "Pay Level 10 (Lieutenant Entry ₹56,100–₹1,77,500)",
    payMatrixRange: "Level 10 (₹56,100–₹1,77,500 + MSP)",
    basicPay: 56100,
    estimatedGross: 105000,
    estimatedInHand: 90000,
    applicationFeeGen: 200,
    applicationFeeRes: 0,
    summary:
      "UPSC Combined Defence Services Examination (CDS I) 2027 for entry to IMA Dehradun, INA Ezhimala, AFA Hyderabad, and OTA Chennai. Notification on 02 Dec 2026; Exam on 11 April 2027.",
    portalUrl: "https://upsc.gov.in",
    portalName: "UPSC Official Portal",
    authority: "Union Public Service Commission (UPSC)",
    examMode: "Written Exam (UPSC) + 5-Day SSB Interview + Medical",
    qualification: "Graduate (IMA/OTA); Engineering Degree (INA); Graduate with Physics/Maths at 10+2 or B.E./B.Tech (AFA)",
    highlights: [
      "Notification Date: 02 December 2026",
      "Last Date to Apply: 22 December 2026",
      "Written Exam Date: 11 April 2027",
      "Ref. CDS (II) 2026 Vacancies: 451 (IMA 100, INA 26, AFA 32, OTA 293)",
    ],
    statCards: [
      { label: "Notification", value: "02 Dec 2026", tone: "violet" },
      { label: "Last Date", value: "22 Dec 2026", tone: "warning" },
      { label: "Exam Date", value: "11 Apr 2027", tone: "success" },
      { label: "Entry Rank", value: "Lieutenant (Level 10)", tone: "default" },
    ],
    data: {
      totalVacancies: 0,
      lastDateToApply: "22 Dec 2026",
      payMatrixRange: "Level 10 (₹56,100–₹1,77,500 + MSP)",
    },
    extraTabs: [
      makeTab("exam-pattern", "Written & SSB", "layers", 2, [
        {
          id: "cds-pattern",
          title: "Written Examination & SSB Scheme",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "Academy-wise Written Papers",
              columns: [
                { key: "academy", label: "Academy", align: "left", format: "text" },
                { key: "papers", label: "Written Papers", align: "left", format: "text" },
                { key: "marks", label: "Written + SSB Marks", align: "center", format: "text" },
              ],
              rows: [
                { academy: "IMA / INA / AFA", papers: "English (100) + GK (100) + Elementary Maths (100)", marks: "300 + 300 SSB" },
                { academy: "OTA (Men & Women)", papers: "English (100) + General Knowledge (100)", marks: "200 + 200 SSB" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-upsc-epfo-2026",
    slug: "upsc-epfo-eo-ao-2026",
    title: "UPSC EPFO Recruitment 2026 (APFC Advt. 52/2026 & EO/AO Status)",
    advtNumber: "Advt. No. 52/2026 (APFC)",
    totalVacancies: 80,
    vacancyDisplay: "80 APFC (EO/AO 2026 Awaited)",
    status: "ACTIVE",
    notificationDate: "2026-08-22",
    applicationStart: "2026-08-22",
    applicationEnd: "2026-09-11",
    lastDateToApplyDisplay: "11 Sep 2026 (APFC Closed)",
    examDateText: "APFC Recruitment Test: 20 Dec 2026 (EO/AO 2026 Awaited)",
    payLevel: "Level 8 (EO/AO) / Level 10 (APFC)",
    payMatrixRange: "Level 8 – Level 10 (₹47,600–₹1,77,500)",
    basicPay: 56100,
    estimatedGross: 98000,
    estimatedInHand: 84000,
    applicationFeeGen: 25,
    applicationFeeRes: 0,
    summary:
      "UPSC EPFO Special Advertisement 52/2026 for 80 Assistant Provident Fund Commissioner (APFC) posts with Recruitment Test on 20 Dec 2026. Standalone 2026 EO/AO notification has not yet been released.",
    portalUrl: "https://upsc.gov.in",
    portalName: "UPSC Official Portal",
    authority: "Union Public Service Commission (UPSC) for EPFO",
    examMode: "Pen-Paper Recruitment Test (RT) + Interview",
    qualification: "Bachelor's Degree in any discipline from Recognized University",
    highlights: [
      "APFC 2026 Advt. 52/2026: 80 Vacancies",
      "APFC Application Window: 22 Aug – 11 Sep 2026 (Closed)",
      "APFC Recruitment Test Date: 20 December 2026",
      "EO/AO 2026 Status: Standalone 2026 Notification Awaited (2025 cycle interview shortlisting out)",
    ],
    statCards: [
      { label: "APFC Vacancies", value: 80, tone: "violet" },
      { label: "APFC RT Exam", value: "20 Dec 2026", tone: "success" },
      { label: "EO/AO 2026", value: "Notif. Awaited", tone: "warning" },
      { label: "Pay Level", value: "Level 8 / Level 10", tone: "default" },
    ],
    data: {
      totalVacancies: 80,
      lastDateToApply: "11 Sep 2026 (APFC Closed)",
      payMatrixRange: "Level 8 – Level 10 (₹47,600–₹1,77,500)",
    },
    extraTabs: [
      makeTab("dates", "Important Dates", "calendar", 2, [
        {
          id: "epfo-dates",
          title: "EPFO APFC 2026 Timeline",
          order: 1,
          visible: true,
          components: [
            {
              type: "timeline",
              events: [
                { label: "Advt. 52/2026 (80 APFC) Application Start", dateText: "22 Aug 2026", status: "completed" },
                { label: "Last Date to Apply Online", dateText: "11 Sep 2026", status: "completed" },
                { label: "EPFO APFC Recruitment Test (RT)", dateText: "20 Dec 2026", status: "active" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-rrb-ntpc-2026",
    slug: "rrb-ntpc-graduate-2026",
    title: "RRB NTPC 2026 (Graduate CEN 06/2026 & UG CEN 07/2026)",
    advtNumber: "CEN 06/2026 & CEN 07/2026",
    totalVacancies: 5236,
    vacancyDisplay: "5,236 Vacancies (3,548 Grad + 1,688 UG)",
    status: "ACTIVE",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Closed (CBT-1 Dec 2026 / Jan 2027)",
    examDateText: "Graduate CBT-1: 23–31 Dec 2026 | UG CBT-1: Jan 2027",
    payLevel: "Pay Level 2 to Pay Level 6 (7th CPC)",
    payMatrixRange: "Level 2 – Level 6 (₹19,900–₹1,12,400)",
    basicPay: 35400,
    estimatedGross: 64000,
    estimatedInHand: 55000,
    applicationFeeGen: 500,
    applicationFeeRes: 250,
    summary:
      "Railway Recruitment Boards (RRB) Non-Technical Popular Categories (NTPC) 2026 for 5,236 total posts: 3,548 Graduate Level (CEN 06/2026) and 1,688 Under-Graduate 10+2 Level (CEN 07/2026).",
    portalUrl: "https://www.rrbcdg.gov.in",
    portalName: "RRB Chandigarh / Official Portal",
    authority: "Railway Recruitment Boards (Ministry of Railways)",
    examMode: "CBT-1 + CBT-2 + CBAT / Typing Skill Test + DV",
    qualification: "Graduation (CEN 06/2026) · 10+2 Intermediate (CEN 07/2026)",
    highlights: [
      "Total Official Vacancies: 5,236 Posts",
      "CEN 06/2026 (Graduate): 3,548 Vacancies — CBT-1 on 23–31 Dec 2026",
      "CEN 07/2026 (10+2 UG): 1,688 Vacancies — CBT-1 First Week Jan 2027",
      "Fee Refund: ₹400 refunded (Gen) / ₹250 refunded (SC/ST/OBC/EWS/Female) on appearing in CBT-1",
    ],
    statCards: [
      { label: "Total Vacancies", value: 5236, tone: "violet" },
      { label: "Graduate (06/2026)", value: 3548, tone: "default" },
      { label: "UG 10+2 (07/2026)", value: 1688, tone: "default" },
      { label: "Grad CBT-1", value: "23–31 Dec 2026", tone: "success" },
    ],
    data: {
      totalVacancies: 5236,
      lastDateToApply: "Closed (CBT-1 Dec 2026 / Jan 2027)",
      payMatrixRange: "Level 2 – Level 6 (₹19,900–₹1,12,400)",
    },
    extraTabs: [
      makeTab("exam-pattern", "CBT-1 & CBT-2", "layers", 2, [
        {
          id: "ntpc-cbt",
          title: "CBT-1 & CBT-2 Structure",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "RRB NTPC Exam Pattern (1/3rd Negative Marking)",
              columns: [
                { key: "stage", label: "Stage", align: "left", format: "text" },
                { key: "ga", label: "General Awareness", align: "center", format: "text" },
                { key: "math", label: "Mathematics", align: "center", format: "text" },
                { key: "reas", label: "Reasoning", align: "center", format: "text" },
                { key: "dur", label: "Duration", align: "center", format: "text" },
              ],
              rows: [
                { stage: "CBT-1 (100 Q / 100 Marks)", ga: "40", math: "30", reas: "30", dur: "90 Min" },
                { stage: "CBT-2 (120 Q / 120 Marks)", ga: "50", math: "35", reas: "35", dur: "90 Min" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-rrb-alp-2026",
    slug: "rrb-alp-2026",
    title: "RRB Assistant Loco Pilot (ALP) 2026 (CEN 01/2026)",
    advtNumber: "CEN 01/2026 (Corrigendum No. 1)",
    totalVacancies: 14627,
    vacancyDisplay: "14,627 Vacancies (Revised)",
    status: "ACTIVE",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Check rrbcdg.gov.in",
    examDateText: "CEN 01/2026 (14,627 Revised Vacancies)",
    payLevel: "Pay Level 2 (₹19,900 + Running Allowance)",
    payMatrixRange: "Level 2 (₹19,900 + Running Allowance)",
    basicPay: 19900,
    estimatedGross: 52000,
    estimatedInHand: 46000,
    applicationFeeGen: 500,
    applicationFeeRes: 250,
    summary:
      "RRB Assistant Loco Pilot (ALP) CEN 01/2026. Total vacancies revised upward from 11,127 to 14,627 via official Corrigendum No. 1 across Indian Railway zones.",
    portalUrl: "https://www.rrbcdg.gov.in",
    portalName: "RRB Official Portal",
    authority: "Railway Recruitment Boards (RRBs)",
    examMode: "CBT-1 + CBT-2 (Part A & B) + CBAT + A-1 Medical",
    qualification: "10th + ITI (NCVT/SCVT) or Diploma / Degree in Engineering",
    highlights: [
      "Revised Vacancies: 14,627 (increased from 11,127 via Corrigendum No. 1)",
      "Medical Standard: Strict A-1 Vision (6/6 without glasses)",
      "Pay: Level-2 Basic ₹19,900 + Kilometre Running Allowance",
      "Selection: CBT-1 -> CBT-2 -> CBAT (Psycho Test) -> DV & Medical",
    ],
    statCards: [
      { label: "Revised Vacancies", value: 14627, tone: "violet" },
      { label: "CEN Number", value: "CEN 01/2026", tone: "default" },
      { label: "Medical Class", value: "A-1 Vision", tone: "warning" },
      { label: "Pay Matrix", value: "Level 2 + Running", tone: "success" },
    ],
    data: {
      totalVacancies: 14627,
      lastDateToApply: "Check rrbcdg.gov.in",
      payMatrixRange: "Level 2 (₹19,900 + Running Allowance)",
    },
    extraTabs: [
      makeTab("selection-medical", "Selection & Medical", "shield-check", 2, [
        {
          id: "alp-sel",
          title: "Selection Stages & A-1 Medical Standard",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Stage 1 (CBT-1)", value: "75 Questions · 60 Min (Screening)" },
                { label: "Stage 2 (CBT-2)", value: "Part A (100 Q, 90 Min) + Part B Trade Test (75 Q, 60 Min)" },
                { label: "Stage 3 (CBAT)", value: "Computer Based Aptitude Test (30% weightage in final merit)" },
                { label: "Medical Standard", value: "A-1: Distant Vision 6/6, 6/6 without glasses; No Colour Blindness" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-rrb-je-2026",
    slug: "rrb-je-2026",
    title: "RRB Junior Engineer (JE), DMS & CMA 2026 (CEN 04/2026)",
    advtNumber: "CEN 04/2026",
    totalVacancies: 4487,
    vacancyDisplay: "4,487 Revised Vacancies",
    status: "ACTIVE",
    notificationDate: "2026-08-13",
    applicationStart: "2026-08-14",
    applicationEnd: "2026-09-13",
    lastDateToApplyDisplay: "13 Sep 2026 (Closed)",
    examDateText: "CBT-1: 27–28 Oct 2026 (Answer Key Nov 2026) | CBT-2 Awaited",
    payLevel: "Pay Level 6 (₹35,400–₹1,12,400)",
    payMatrixRange: "Level 6 (₹35,400–₹1,12,400)",
    basicPay: 35400,
    estimatedGross: 62000,
    estimatedInHand: 54000,
    applicationFeeGen: 500,
    applicationFeeRes: 250,
    summary:
      "RRB CEN 04/2026 for 4,487 revised vacancies of Junior Engineer (JE), Depot Material Superintendent (DMS), and Chemical & Metallurgical Assistant (CMA).",
    portalUrl: "https://www.rrbcdg.gov.in",
    portalName: "RRB Official Portal",
    authority: "Railway Recruitment Boards (RRBs)",
    examMode: "CBT-1 (Screening) + CBT-2 (Technical) + DV + Medical",
    qualification: "Diploma / Degree in Relevant Engineering Discipline (or B.Sc Chemistry/Physics for CMA)",
    highlights: [
      "CEN 04/2026 Revised Vacancies: 4,487 Posts",
      "Notification: 13 Aug 2026 | Applied: 14 Aug – 13 Sep 2026",
      "CBT-1 Conducted: 27–28 Oct 2026 (Answer Key Released Nov 2026)",
      "CBT-2 Schedule: To be announced on regional RRB portals",
    ],
    statCards: [
      { label: "Total Vacancies", value: 4487, tone: "violet" },
      { label: "Pay Scale", value: "Level 6 (₹35,400+)", tone: "default" },
      { label: "CBT-1 Status", value: "Answer Key Out", tone: "success" },
      { label: "Next Stage", value: "CBT-2 Awaited", tone: "warning" },
    ],
    data: {
      totalVacancies: 4487,
      lastDateToApply: "13 Sep 2026 (Closed)",
      payMatrixRange: "Level 6 (₹35,400–₹1,12,400)",
    },
    extraTabs: [
      makeTab("dates", "Important Dates", "calendar", 2, [
        {
          id: "je-dates",
          title: "CEN 04/2026 Timeline",
          order: 1,
          visible: true,
          components: [
            {
              type: "timeline",
              events: [
                { label: "Detailed Notification CEN 04/2026", dateText: "13 Aug 2026", status: "completed" },
                { label: "Online Application Window", dateText: "14 Aug – 13 Sep 2026", status: "completed" },
                { label: "CBT-1 Examination", dateText: "27–28 Oct 2026", status: "completed" },
                { label: "CBT-1 Answer Key Released", dateText: "Nov 2026", status: "completed" },
                { label: "CBT-2 Technical Examination", dateText: "TBA", status: "active" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-ibps-po-2026",
    slug: "ibps-po-xv-2026",
    title: "IBPS PO / MT 2026 (CRP PO/MT-XVI)",
    advtNumber: "CRP PO/MT-XVI (ibps.in)",
    totalVacancies: 7565,
    vacancyDisplay: "7,565 Official Vacancies",
    status: "ACTIVE",
    notificationDate: "2026-07-01",
    applicationStart: "2026-07-01",
    applicationEnd: null,
    lastDateToApplyDisplay: "Notified 01 Jul 2026",
    examDateText: "CRP PO/MT-XVI (Prelims, Mains & Interview across 11 PSBs)",
    payLevel: "JMGS-I Scale (₹48,480–₹85,920)",
    payMatrixRange: "JMGS-I (₹48,480–₹85,920)",
    basicPay: 48480,
    estimatedGross: 86000,
    estimatedInHand: 74000,
    applicationFeeGen: 850,
    applicationFeeRes: 175,
    summary:
      "Institute of Banking Personnel Selection (IBPS) CRP PO/MT-XVI 2026 for 7,565 Probationary Officer / Management Trainee vacancies across 11 Public Sector Banks.",
    portalUrl: "https://www.ibps.in",
    portalName: "IBPS Official Portal",
    authority: "Institute of Banking Personnel Selection (IBPS)",
    examMode: "Online Prelims + Mains (Objective + Descriptive) + Interview (80:20)",
    qualification: "Graduation in any discipline from Recognized University",
    highlights: [
      "Official Notification: 01 July 2026 (CRP PO/MT-XVI)",
      "Total Vacancies: 7,565 across 11 Public Sector Banks",
      "Starting Basic Pay: ₹48,480 (12th Bipartite Settlement)",
      "Age Limit: 20 to 30 Years",
    ],
    statCards: [
      { label: "Total Vacancies", value: 7565, tone: "violet" },
      { label: "Starting Basic", value: "₹48,480", tone: "default" },
      { label: "Participating Banks", value: "11 PSBs", tone: "default" },
      { label: "Merit Ratio", value: "80:20 (Mains:Int)", tone: "success" },
    ],
    data: {
      totalVacancies: 7565,
      lastDateToApply: "Notified 01 Jul 2026",
      payMatrixRange: "JMGS-I (₹48,480–₹85,920)",
    },
    extraTabs: [
      makeTab("exam-pattern", "Prelims & Mains", "layers", 2, [
        {
          id: "ibps-po-pat",
          title: "Prelims & Mains Examination Pattern",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "IBPS PO Selection Phases",
              columns: [
                { key: "phase", label: "Phase", align: "left", format: "text" },
                { key: "details", label: "Sections & Duration", align: "left", format: "text" },
                { key: "marks", label: "Marks", align: "center", format: "text" },
              ],
              rows: [
                { phase: "Prelims (60 Min)", details: "English (30) + Quant (35) + Reasoning (35)", marks: "100" },
                { phase: "Mains (3h + 30m)", details: "Reasoning & Computer, GA/Banking, English, DI + Descriptive Letter/Essay", marks: "200 + 25" },
                { phase: "Interview", details: "Conducted by Participating PSBs & IBPS", marks: "100" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-ibps-clerk-2026",
    slug: "ibps-clerk-xv-2026",
    title: "IBPS Clerk / CSA 2026 (CRP CSA-XVI)",
    advtNumber: "CRP CSA-XVI (ibps.in)",
    totalVacancies: 11663,
    vacancyDisplay: "11,663 Official Vacancies",
    status: "ACTIVE",
    notificationDate: "2026-08-01",
    applicationStart: "2026-08-01",
    applicationEnd: null,
    lastDateToApplyDisplay: "Notified 01 Aug 2026",
    examDateText: "CRP CSA-XVI (Prelims & Mains — No Interview)",
    payLevel: "12th BPS Clerical (₹24,050–₹64,480)",
    payMatrixRange: "Clerical (₹24,050–₹64,480)",
    basicPay: 24050,
    estimatedGross: 44000,
    estimatedInHand: 38500,
    applicationFeeGen: 850,
    applicationFeeRes: 175,
    summary:
      "IBPS Customer Service Associate (Clerk) CRP CSA-XVI 2026 for 11,663 state-wise vacancies across 11 Public Sector Banks. Final selection purely on Mains score (no interview).",
    portalUrl: "https://www.ibps.in",
    portalName: "IBPS Official Portal",
    authority: "Institute of Banking Personnel Selection (IBPS)",
    examMode: "Online Prelims + Mains (No Interview · State-wise Merit)",
    qualification: "Graduation + Computer Literacy + Local State Language Proficiency",
    highlights: [
      "Official Notification: 01 August 2026 (CRP CSA-XVI)",
      "Total Vacancies: 11,663 State-wise Clerical Posts",
      "Selection: Prelims (Qualifying) -> Mains (100% Merit, No Interview)",
      "Starting Basic Pay: ₹24,050 (12th Bipartite Settlement)",
    ],
    statCards: [
      { label: "Total Vacancies", value: 11663, tone: "violet" },
      { label: "Starting Basic", value: "₹24,050", tone: "default" },
      { label: "Interview", value: "No Interview", tone: "success" },
      { label: "Age Limit", value: "20 – 28 Years", tone: "default" },
    ],
    data: {
      totalVacancies: 11663,
      lastDateToApply: "Notified 01 Aug 2026",
      payMatrixRange: "Clerical (₹24,050–₹64,480)",
    },
    extraTabs: [
      makeTab("exam-pattern", "Prelims & Mains", "layers", 2, [
        {
          id: "ibps-clk-pat",
          title: "Prelims & Mains Structure",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Prelims (100 Marks · 60 Min)", value: "English (30) + Numerical Ability (35) + Reasoning (35)" },
                { label: "Mains (200 Marks · 160 Min)", value: "General/Financial Awareness (50) + English (40) + Reasoning & Computer (60) + Quant (50)" },
                { label: "Negative Marking", value: "0.25 Mark per wrong answer" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-sbi-po-2026",
    slug: "sbi-po-2026",
    title: "SBI Probationary Officer (PO) 2026",
    advtNumber: "CRPD/PO/2026-27/09",
    totalVacancies: 1500,
    vacancyDisplay: "1,500 Vacancies (1,446 Fresh + 54 Backlog)",
    status: "ACTIVE",
    notificationDate: "2026-06-18",
    applicationStart: "2026-06-18",
    applicationEnd: null,
    lastDateToApplyDisplay: "Advt. 18 Jun 2026",
    examDateText: "CRPD/PO/2026-27/09 (Prelims, Mains & Phase-III)",
    payLevel: "JMGS-I (₹48,480 + 4 Advance Increments)",
    payMatrixRange: "JMGS-I (₹56,480 Starting Basic)",
    basicPay: 56480,
    estimatedGross: 105000,
    estimatedInHand: 88000,
    applicationFeeGen: 750,
    applicationFeeRes: 0,
    summary:
      "State Bank of India (SBI) Probationary Officer 2026 (CRPD/PO/2026-27/09) for 1,500 vacancies (1,446 regular + 54 backlog). Includes 4 advance increments at joining.",
    portalUrl: "https://sbi.co.in/web/careers",
    portalName: "SBI Careers Official Portal",
    authority: "State Bank of India (CRPD)",
    examMode: "Phase-I (Prelims) + Phase-II (Mains + Descriptive) + Phase-III (Psychometric + GE + Interview)",
    qualification: "Graduation in any discipline from Recognized University",
    highlights: [
      "Advertisement: CRPD/PO/2026-27/09 (Released 18 Jun 2026)",
      "Total Vacancies: 1,500 (1,446 Regular + 54 Backlog)",
      "Starting Basic: ₹48,480 + 4 Advance Increments (₹56,480)",
      "Age Limit: 21 to 30 Years",
    ],
    statCards: [
      { label: "Total Vacancies", value: 1500, tone: "violet" },
      { label: "Starting Basic", value: "₹56,480", tone: "success" },
      { label: "Advt. No.", value: "2026-27/09", tone: "default" },
      { label: "Fee (SC/ST/PwBD)", value: "₹0 (Exempted)", tone: "default" },
    ],
    data: {
      totalVacancies: 1500,
      lastDateToApply: "Advt. 18 Jun 2026",
      payMatrixRange: "JMGS-I (₹56,480 Starting Basic)",
    },
    extraTabs: [
      makeTab("selection", "3-Phase Selection", "layers", 2, [
        {
          id: "sbi-po-sel",
          title: "Phase-I, Phase-II & Phase-III",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Phase-I (Prelims)", value: "100 Q / 100 Marks (English 30, Quant 35, Reasoning 35)" },
                { label: "Phase-II (Mains)", value: "200 Marks Objective + 50 Marks Descriptive Test" },
                { label: "Phase-III", value: "Psychometric Test + Group Exercise (20) + Personal Interview (30)" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-sbi-clerk-2026",
    slug: "sbi-junior-associate-2026",
    title: "SBI Junior Associate (Customer Support & Sales) 2026",
    advtNumber: "SBI Junior Associate 2026 (sbi.co.in)",
    totalVacancies: 9766,
    vacancyDisplay: "9,766 Official Vacancies",
    status: "ACTIVE",
    notificationDate: "2026-08-11",
    applicationStart: "2026-08-11",
    applicationEnd: null,
    lastDateToApplyDisplay: "Notified 11 Aug 2026",
    examDateText: "Notified 11 Aug 2026 (Prelims, Mains & LPT)",
    payLevel: "Clerical Cadre (₹24,050–₹64,480)",
    payMatrixRange: "Clerical (₹24,050–₹64,480)",
    basicPay: 24050,
    estimatedGross: 46000,
    estimatedInHand: 40500,
    applicationFeeGen: 750,
    applicationFeeRes: 0,
    summary:
      "State Bank of India (SBI) Junior Associate (Clerk) 2026 recruitment for 9,766 vacancies notified on 11 August 2026 across all SBI Circles.",
    portalUrl: "https://sbi.co.in/web/careers",
    portalName: "SBI Careers Official Portal",
    authority: "State Bank of India (CRPD)",
    examMode: "Online Prelims + Mains + Local Language Proficiency Test (LPT) · No Interview",
    qualification: "Graduation in any discipline + Proficiency in Local Language",
    highlights: [
      "Official Notification: 11 August 2026",
      "Total Vacancies: 9,766 Junior Associate Posts",
      "No Interview: Selection purely via Mains Score + LPT",
      "Age Limit: 20 to 28 Years",
    ],
    statCards: [
      { label: "Total Vacancies", value: 9766, tone: "violet" },
      { label: "Starting Basic", value: "₹24,050", tone: "default" },
      { label: "Interview", value: "No Interview", tone: "success" },
      { label: "Fee (SC/ST/PwBD)", value: "₹0 (Exempted)", tone: "default" },
    ],
    data: {
      totalVacancies: 9766,
      lastDateToApply: "Notified 11 Aug 2026",
      payMatrixRange: "Clerical (₹24,050–₹64,480)",
    },
    extraTabs: [
      makeTab("selection", "Exam & LPT", "layers", 2, [
        {
          id: "sbi-clk-sel",
          title: "Prelims, Mains & Language Proficiency Test",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Prelims (100 Marks · 60 Min)", value: "English (30) + Numerical Ability (35) + Reasoning (35)" },
                { label: "Mains (200 Marks · 160 Min)", value: "General/Financial Awareness (50) + English (40) + Quant (50) + Reasoning & Computer (60)" },
                { label: "Local Language Test (LPT)", value: "Mandatory for candidates without 10th/12th marksheet showing local language" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-bpsc-71-cce",
    slug: "bpsc-71st-cce-2026",
    title: "BPSC 71st Integrated CCE 2026",
    advtNumber: "BPSC 71st Integrated CCE",
    totalVacancies: 1298,
    vacancyDisplay: "1,298+ Posts (DV Dec 2026)",
    status: "RESULT_ANNOUNCED",
    notificationDate: "2025-06-01",
    applicationStart: "2025-06-01",
    applicationEnd: null,
    lastDateToApplyDisplay: "Closed (DV 01–28 Dec 2026)",
    examDateText: "Mains Result: 06 Nov 2026 | DV: 01–28 Dec 2026 (Patna)",
    payLevel: "Bihar Pay Level 7 to Level 9",
    payMatrixRange: "Level 7 – Level 9 (₹44,900–₹1,67,800)",
    basicPay: 53100,
    estimatedGross: 88000,
    estimatedInHand: 76000,
    applicationFeeGen: 600,
    applicationFeeRes: 150,
    summary:
      "Bihar Public Service Commission (BPSC) 71st Integrated Combined Competitive Examination for 1,298+ state gazetted posts (SDM, DSP, DCO, FAO). Mains result declared 06 Nov 2026; Document Verification ongoing 01–28 Dec 2026 for 3,392 shortlisted candidates.",
    portalUrl: "https://bpsc.bih.nic.in",
    portalName: "BPSC Official Portal",
    authority: "Bihar Public Service Commission (BPSC)",
    examMode: "Prelims + Mains (Written) + Document Verification & Interview",
    qualification: "Bachelor's Degree from Recognized University",
    highlights: [
      "Vacancies: ~1,298 to 1,400+ Posts (SDM, DSP, FAO, etc.)",
      "Prelims Held: 13 Sep 2025 (Result 18 Nov 2025)",
      "Mains Held: 25–30 Apr 2026 (Result Declared 06 Nov 2026)",
      "Ongoing DV: 01–28 Dec 2026 at BPSC Office, Patna (3,392 candidates)",
    ],
    statCards: [
      { label: "Total Vacancies", value: "1,298+", tone: "violet" },
      { label: "Mains Result", value: "06 Nov 2026", tone: "success" },
      { label: "Shortlisted DV", value: 3392, tone: "default" },
      { label: "DV Schedule", value: "01–28 Dec 2026", tone: "warning" },
    ],
    data: {
      totalVacancies: 1298,
      lastDateToApply: "Closed (DV 01–28 Dec 2026)",
      payMatrixRange: "Level 7 – Level 9 (₹44,900–₹1,67,800)",
    },
    extraTabs: [
      makeTab("timeline", "Selection Timeline", "calendar", 2, [
        {
          id: "bpsc-71-tl",
          title: "71st CCE Official Progression",
          order: 1,
          visible: true,
          components: [
            {
              type: "timeline",
              events: [
                { label: "Preliminary Examination Conducted", dateText: "13 Sep 2025", status: "completed" },
                { label: "Prelims Result Declared", dateText: "18 Nov 2025", status: "completed" },
                { label: "Mains Written Examination", dateText: "25–30 Apr 2026", status: "completed" },
                { label: "Mains Result Declared (3,392 Shortlisted)", dateText: "06 Nov 2026", status: "completed" },
                { label: "Document Verification (BPSC Office, Patna)", dateText: "01–28 Dec 2026", status: "active" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-bpsc-tre-4",
    slug: "bpsc-tre-4-teacher-2026",
    title: "BPSC TRE 4.0 School Teacher 2026",
    advtNumber: "Advt. No. 15/2026 (Revised)",
    totalVacancies: 32388,
    vacancyDisplay: "32,388+ Posts (Advt. 15/2026)",
    status: "ACTIVE",
    notificationDate: "2026-09-22",
    applicationStart: "2026-09-25",
    applicationEnd: "2026-11-03",
    lastDateToApplyDisplay: "03 Nov 2026 (Closed)",
    examDateText: "Application Closed 03 Nov 2026 | Exam Date Awaited on bpsc.bih.nic.in",
    payLevel: "Bihar School Teacher Cadre",
    payMatrixRange: "₹25,000 – ₹32,000 Basic + Allowances",
    basicPay: 28000,
    estimatedGross: 48000,
    estimatedInHand: 42000,
    applicationFeeGen: 750,
    applicationFeeRes: 200,
    summary:
      "BPSC Teacher Recruitment Examination (TRE 4.0) Advt. No. 15/2026 for ~32,388 to 33,320 school teacher posts across Classes 1–5, 6–8, 9–10, and 11–12 in Bihar.",
    portalUrl: "https://bpsc.bih.nic.in",
    portalName: "BPSC Official Portal",
    authority: "Bihar Public Service Commission (BPSC)",
    examMode: "OMR Written Examination (Single-Paper with Language & Subject Parts) + DV",
    qualification: "D.El.Ed / B.Ed + CTET / BTET / STET as per Class Level",
    highlights: [
      "Revised Notification (Advt. 15/2026): 22 September 2026",
      "Online Application: 25 Sep 2026 – 03 Nov 2026 (Extended)",
      "Total Posts: ~32,388 (Primary, Middle, Secondary & Sr. Secondary)",
      "Exam Schedule: To be announced on bpsc.bih.nic.in",
    ],
    statCards: [
      { label: "Total Vacancies", value: 32388, tone: "violet" },
      { label: "Higher Sec (11–12)", value: 16101, tone: "default" },
      { label: "Middle (6–8)", value: 8563, tone: "default" },
      { label: "Application", value: "Closed 03 Nov 2026", tone: "warning" },
    ],
    data: {
      totalVacancies: 32388,
      lastDateToApply: "03 Nov 2026 (Closed)",
      payMatrixRange: "₹25,000 – ₹32,000 Basic + Allowances",
    },
    extraTabs: [
      makeTab("vacancies", "Class-wise Posts", "users", 2, [
        {
          id: "tre4-vac",
          title: "Class-wise Vacancy & Eligibility Breakdown",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "BPSC TRE 4.0 Distribution",
              columns: [
                { key: "level", label: "Teacher Level", align: "left", format: "text" },
                { key: "posts", label: "Approx. Vacancies", align: "right", format: "text" },
                { key: "qual", label: "TET / Essential Requirement", align: "left", format: "text" },
              ],
              rows: [
                { level: "Primary (Classes 1–5)", posts: "~3,847", qual: "12th + D.El.Ed + CTET Paper-I / BTET" },
                { level: "Middle (Classes 6–8)", posts: "~8,563", qual: "Graduation + D.El.Ed/B.Ed + CTET Paper-II / BTET" },
                { level: "Secondary (Classes 9–10)", posts: "~3,877", qual: "Graduation + B.Ed + Bihar STET Paper-I" },
                { level: "Higher Secondary (Classes 11–12)", posts: "~16,101", qual: "Post-Graduation + B.Ed + Bihar STET Paper-II" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-bssc-4-cgl",
    slug: "bssc-4th-cgl-2026",
    title: "BSSC 4th Graduate Level (CGL-4) 2026",
    advtNumber: "Advt. No. 05/2025",
    totalVacancies: 1883,
    vacancyDisplay: "1,883 Revised Vacancies",
    status: "ACTIVE",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Closed (Prelims Awaited)",
    examDateText: "Applications Concluded | Prelims Date Awaited on bssc.bihar.gov.in",
    payLevel: "Bihar Pay Level 5 to Level 7",
    payMatrixRange: "Level 5 – Level 7 (₹29,200–₹1,42,400)",
    basicPay: 44900,
    estimatedGross: 72000,
    estimatedInHand: 62000,
    applicationFeeGen: 540,
    applicationFeeRes: 135,
    summary:
      "Bihar Staff Selection Commission (BSSC) 4th Graduate Level Combined Competitive Examination (Advt. 05/2025) for 1,883 revised vacancies including ASO, Planning Assistant, Auditor, and DEO Grade C.",
    portalUrl: "https://bssc.bihar.gov.in",
    portalName: "BSSC Official Portal",
    authority: "Bihar Staff Selection Commission (BSSC)",
    examMode: "Prelims + Mains (Objective OMR) + Document Verification",
    qualification: "Graduation from Recognized University",
    highlights: [
      "Advertisement No.: 05/2025",
      "Revised Vacancies: 1,883 Posts (increased from initial estimate)",
      "Key Posts: ASO (Level-7), Planning Assistant, JSA, Auditor, DEO Grade C",
      "Prelims Date: Awaited on bssc.bihar.gov.in",
    ],
    statCards: [
      { label: "Total Vacancies", value: 1883, tone: "violet" },
      { label: "Advt. Number", value: "05/2025", tone: "default" },
      { label: "Top Pay Level", value: "Level 7 (ASO)", tone: "success" },
      { label: "Prelims Status", value: "Date Awaited", tone: "warning" },
    ],
    data: {
      totalVacancies: 1883,
      lastDateToApply: "Closed (Prelims Awaited)",
      payMatrixRange: "Level 5 – Level 7 (₹29,200–₹1,42,400)",
    },
    extraTabs: [
      makeTab("exam-pattern", "Exam Pattern", "layers", 2, [
        {
          id: "bssc-cgl-pat",
          title: "Prelims & Mains Exam Structure",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Total Questions (Prelims)", value: "150 Objective Questions (600 Marks · 2h 15m)" },
                { label: "Sections", value: "General Studies (50), General Science & Maths (50), Mental Ability (50)" },
                { label: "Marking Scheme", value: "+4 for correct, -1 for wrong answer" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-bssc-inter-2026",
    slug: "bssc-2nd-inter-level-2026",
    title: "BSSC 2nd Inter Level Combined Competitive 2026",
    advtNumber: "Advt. No. 02/2023 (A) — Revised",
    totalVacancies: 26426,
    vacancyDisplay: "26,426 Finalized Vacancies",
    status: "CLOSED",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Closed (Prelims Awaited)",
    examDateText: "Applications Closed | Prelims Schedule Awaited on bssc.bihar.gov.in",
    payLevel: "Bihar Pay Level 2 to Level 4",
    payMatrixRange: "Level 2 – Level 4 (₹19,900–₹81,100)",
    basicPay: 19900,
    estimatedGross: 36000,
    estimatedInHand: 31500,
    applicationFeeGen: 540,
    applicationFeeRes: 135,
    summary:
      "BSSC 2nd Inter Level Examination (Advt. 02/2023 A) finalized at 26,426 posts via official corrigenda covering LDC, Revenue Staff (Rajaswa Karmchari), Panchayat Secretary, and Typist-cum-Clerk.",
    portalUrl: "https://bssc.bihar.gov.in",
    portalName: "BSSC Official Portal",
    authority: "Bihar Staff Selection Commission (BSSC)",
    examMode: "Prelims + Mains + Typing / Computer Test (Post-specific)",
    qualification: "10+2 Intermediate Pass from Recognized Board",
    highlights: [
      "Finalized Vacancies: 26,426 Posts (via official corrigenda)",
      "Major Posts: LDC, Rajaswa Karmchari, Panchayat Secretary, Bench Clerk",
      "Application Status: Closed",
      "Prelims Date: Formal schedule awaited on bssc.bihar.gov.in",
    ],
    statCards: [
      { label: "Total Vacancies", value: 26426, tone: "violet" },
      { label: "Advt. Number", value: "02/2023 (A)", tone: "default" },
      { label: "Qualification", value: "10+2 Inter", tone: "default" },
      { label: "Prelims Status", value: "Date Awaited", tone: "warning" },
    ],
    data: {
      totalVacancies: 26426,
      lastDateToApply: "Closed (Prelims Awaited)",
      payMatrixRange: "Level 2 – Level 4 (₹19,900–₹81,100)",
    },
    extraTabs: [
      makeTab("posts", "Major Posts", "briefcase", 2, [
        {
          id: "bssc-inter-posts",
          title: "Key Departments & Posts",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Panchayati Raj Dept.", value: "Panchayat Secretary & LDC" },
                { label: "Revenue & Land Reforms", value: "Rajaswa Karmchari (Revenue Staff)" },
                { label: "Health & General Admin", value: "Filaria Inspector, Typist-cum-Clerk, Bench Clerk" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-csbc-constable-2026",
    slug: "bihar-police-constable-2026",
    title: "CSBC Bihar Police Constable 2026 (Special Branch & Operator)",
    advtNumber: "Advt. 01/2026 (83) & 02/2026 (993)",
    totalVacancies: 1076,
    vacancyDisplay: "1,076 Posts (Advt. 01 & 02/2026)",
    status: "ACTIVE",
    notificationDate: "2026-01-29",
    applicationStart: "2026-02-06",
    applicationEnd: "2026-03-31",
    lastDateToApplyDisplay: "31 Mar 2026 (Closed)",
    examDateText: "Special Branch Exam: 24 Jun 2026 | Operator Updates on csbc.bihar.gov.in",
    payLevel: "Bihar Pay Level 3 (₹21,700–₹69,100)",
    payMatrixRange: "Level 3 (₹21,700–₹69,100)",
    basicPay: 21700,
    estimatedGross: 38000,
    estimatedInHand: 33000,
    applicationFeeGen: 675,
    applicationFeeRes: 180,
    summary:
      "Central Selection Board of Constable (CSBC), Bihar 2026 constable recruitments: Advt. 01/2026 (83 Special Branch GD Close Cadre) and Advt. 02/2026 (993 Constable Operator).",
    portalUrl: "https://csbc.bihar.gov.in",
    portalName: "CSBC Bihar Official Portal",
    authority: "Central Selection Board of Constable (CSBC), Bihar",
    examMode: "Written Examination + PET/PST + DV + Medical",
    qualification: "10+2 Intermediate (PCM Science required for Constable Operator 02/2026)",
    highlights: [
      "Advt. 01/2026: 83 Special Branch Constable (Exam held 24 Jun 2026)",
      "Advt. 02/2026: 993 Constable Operator (Applied 01–31 Mar 2026)",
      "Pay Matrix: Bihar Level-3 (₹21,700 – ₹69,100)",
      "Selection: Written Exam -> Physical Efficiency/Standard Test (PET/PST)",
    ],
    statCards: [
      { label: "Total 2026 Posts", value: 1076, tone: "violet" },
      { label: "Operator (02/2026)", value: 993, tone: "default" },
      { label: "Special Branch (01/26)", value: 83, tone: "default" },
      { label: "Pay Level", value: "Level 3 (₹21,700+)", tone: "success" },
    ],
    data: {
      totalVacancies: 1076,
      lastDateToApply: "31 Mar 2026 (Closed)",
      payMatrixRange: "Level 3 (₹21,700–₹69,100)",
    },
    extraTabs: [
      makeTab("notifications", "2026 Cycles", "file-text", 2, [
        {
          id: "csbc-cycles",
          title: "CSBC 2026 Official Advertisements",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "2026 Constable Notifications",
              columns: [
                { key: "advt", label: "Advt. No.", align: "left", format: "text" },
                { key: "post", label: "Post", align: "left", format: "text" },
                { key: "vac", label: "Vacancies", align: "center", format: "text" },
                { key: "status", label: "Schedule", align: "left", format: "text" },
              ],
              rows: [
                { advt: "01/2026", post: "Special Branch Constable (GD Close Cadre)", vac: "83", status: "Applied 06 Feb–05 Mar; Exam 24 Jun 2026" },
                { advt: "02/2026", post: "Bihar Police Constable (Operator)", vac: "993", status: "Applied 01–31 Mar 2026 (10+2 PCM)" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-uppsc-pcs-2026",
    slug: "uppsc-pcs-2026",
    title: "UPPSC Combined State / Upper Subordinate (PCS) 2026",
    advtNumber: "Advt. No. A-1/E-1/2026",
    totalVacancies: 500,
    vacancyDisplay: "~500 Official Vacancies",
    status: "ACTIVE",
    notificationDate: "2026-06-25",
    applicationStart: "2026-06-25",
    applicationEnd: "2026-08-03",
    lastDateToApplyDisplay: "03 Aug 2026 (Closed)",
    examDateText: "Prelims: 06 December 2026 (Admit Card Out 01 Dec 2026)",
    payLevel: "UP Pay Level 9 to Level 10",
    payMatrixRange: "Level 9 – Level 10 (₹53,100–₹1,77,500)",
    basicPay: 56100,
    estimatedGross: 94000,
    estimatedInHand: 81000,
    applicationFeeGen: 125,
    applicationFeeRes: 65,
    summary:
      "UPPSC PCS 2026 (Advt. A-1/E-1/2026) for approx. 500 Group A & Group B gazetted posts (SDM, DSP, BDO, etc.). Prelims scheduled on 06 December 2026 across 75 UP districts; Admit Card released 01 Dec 2026.",
    portalUrl: "https://uppsc.up.nic.in",
    portalName: "UPPSC Official Portal",
    authority: "Uttar Pradesh Public Service Commission (UPPSC)",
    examMode: "Offline OMR Prelims + Written Mains + Personality Interview",
    qualification: "Bachelor's Degree from Recognized University (+ OTR Mandatory)",
    highlights: [
      "Advertisement: A-1/E-1/2026 (Notified 25 Jun 2026)",
      "Total Vacancies: ~500 Posts (SDM, DSP, BDO, ARTO, etc.)",
      "Admit Card Released: 01 December 2026 (uppsc.up.nic.in)",
      "Prelims Exam Date: 06 December 2026 (GS 9:30–11:30 AM, CSAT 2:30–4:30 PM)",
    ],
    statCards: [
      { label: "Total Vacancies", value: "~500", tone: "violet" },
      { label: "Admit Card", value: "Out 01 Dec 2026", tone: "success" },
      { label: "Prelims Exam", value: "06 Dec 2026", tone: "warning" },
      { label: "Exam Districts", value: "75 Districts (UP)", tone: "default" },
    ],
    data: {
      totalVacancies: 500,
      lastDateToApply: "03 Aug 2026 (Closed)",
      payMatrixRange: "Level 9 – Level 10 (₹53,100–₹1,77,500)",
    },
    extraTabs: [
      makeTab("dates", "Prelims Schedule", "calendar", 2, [
        {
          id: "uppsc-dates",
          title: "UPPSC PCS 2026 Timeline & Exam Shifts",
          order: 1,
          visible: true,
          components: [
            {
              type: "timeline",
              events: [
                { label: "Advt. A-1/E-1/2026 & OTR Application Open", dateText: "25 Jun 2026", status: "completed" },
                { label: "Last Date to Apply & Pay Fee", dateText: "03 Aug 2026", status: "completed" },
                { label: "Exam City Intimation Slip Released", dateText: "27 Nov 2026", status: "completed" },
                { label: "Admit Card Released on uppsc.up.nic.in", dateText: "01 Dec 2026", status: "completed" },
                { label: "UPPSC PCS Prelims (Paper-I: 9:30 AM | Paper-II: 2:30 PM)", dateText: "06 Dec 2026", status: "active" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-kvs-teaching-2026",
    slug: "kvs-prt-tgt-pgt-2026",
    title: "KVS PRT, TGT & PGT Recruitment 2026",
    advtNumber: "KVS Regular & Samvida Sathi",
    totalVacancies: 0,
    vacancyDisplay: "Check kvsangathan.nic.in",
    status: "UPCOMING",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Check kvsangathan.nic.in",
    examDateText: "Regular CBT & Samvida Sathi Walk-ins on kvsangathan.nic.in",
    payLevel: "Level 6 (PRT) / Level 7 (TGT) / Level 8 (PGT)",
    payMatrixRange: "Level 6 – Level 8 (₹35,400–₹1,51,100)",
    basicPay: 35400,
    estimatedGross: 65000,
    estimatedInHand: 56000,
    applicationFeeGen: 1500,
    applicationFeeRes: 0,
    summary:
      "Kendriya Vidyalaya Sangathan (KVS) teaching recruitment for PRT, TGT & PGT cadres. Regular central drives are conducted via CBSE CBT + Interview; contractual engagements run via Samvida Sathi Portal.",
    portalUrl: "https://kvsangathan.nic.in",
    portalName: "KVS Official Portal",
    authority: "Kendriya Vidyalaya Sangathan (KVS)",
    examMode: "Regular: CBT + Demo Teaching & Interview | Contractual: Samvida Sathi Walk-in",
    qualification: "D.El.Ed / B.Ed + CTET (Paper I for PRT, Paper II for TGT) + Master's for PGT",
    highlights: [
      "Official Regular Portal: kvsangathan.nic.in (Announcements)",
      "Contractual Portal: samvida-sathi.kvs.gov.in",
      "Pay Levels: PRT Level-6 (₹35,400) · TGT Level-7 (₹44,900) · PGT Level-8 (₹47,600)",
      "Selection: CBT + Performance Test / Interview",
    ],
    statCards: [
      { label: "Vacancies", value: "Per KVS Notice", tone: "warning" },
      { label: "PRT / TGT / PGT", value: "Level 6 / 7 / 8", tone: "default" },
      { label: "Contractual", value: "Samvida Sathi", tone: "default" },
      { label: "Selection", value: "CBT + Interview", tone: "success" },
    ],
    data: {
      totalVacancies: 0,
      lastDateToApply: "Check kvsangathan.nic.in",
      payMatrixRange: "Level 6 – Level 8 (₹35,400–₹1,51,100)",
    },
    extraTabs: [
      makeTab("cadres", "Cadres & Pay", "briefcase", 2, [
        {
          id: "kvs-cadres",
          title: "KVS Teaching Cadres & Pay Scales",
          order: 1,
          visible: true,
          components: [
            {
              type: "table",
              title: "7th CPC Pay Levels",
              columns: [
                { key: "cadre", label: "Cadre", align: "left", format: "text" },
                { key: "level", label: "Pay Level", align: "center", format: "text" },
                { key: "qual", label: "Essential Qualification", align: "left", format: "text" },
              ],
              rows: [
                { cadre: "Primary Teacher (PRT)", level: "Level-6 (₹35,400–₹1,12,400)", qual: "12th (50%) + D.El.Ed/JBT + CTET Paper-I" },
                { cadre: "Trained Graduate Teacher (TGT)", level: "Level-7 (₹44,900–₹1,42,400)", qual: "Graduation (50%) + B.Ed + CTET Paper-II" },
                { cadre: "Post Graduate Teacher (PGT)", level: "Level-8 (₹47,600–₹1,51,100)", qual: "Post-Graduation (50%) in Subject + B.Ed" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },

  {
    recruitmentId: "rec-ntpc-et-2026",
    slug: "ntpc-executive-trainee-2026",
    title: "NTPC Engineering Executive Trainee (EET) 2026 via GATE",
    advtNumber: "NTPC EET via GATE (careers.ntpc.co.in)",
    totalVacancies: 0,
    vacancyDisplay: "Check careers.ntpc.co.in",
    status: "ACTIVE",
    notificationDate: null,
    applicationStart: null,
    applicationEnd: null,
    lastDateToApplyDisplay: "Check careers.ntpc.co.in",
    examDateText: "GATE Score Shortlisting & DV (Check careers.ntpc.co.in)",
    payLevel: "E1 Grade IDA (₹40,000–₹1,40,000)",
    payMatrixRange: "E1 Grade IDA (₹40,000–₹1,40,000)",
    basicPay: 40000,
    estimatedGross: 92000,
    estimatedInHand: 75000,
    applicationFeeGen: 300,
    applicationFeeRes: 0,
    summary:
      "NTPC Limited (Maharatna PSU) recruitment for Engineering Executive Trainees (EET) in Electrical, Mechanical, Electronics, Instrumentation, Civil & CS disciplines via valid GATE score.",
    portalUrl: "https://careers.ntpc.co.in",
    portalName: "NTPC Careers Official Portal",
    authority: "NTPC Limited (Maharatna PSU)",
    examMode: "Valid GATE Score Shortlisting + Document Verification / Interview",
    qualification: "B.E. / B.Tech / AMIE with minimum 65% marks (55% SC/ST/PwBD) + Valid GATE",
    highlights: [
      "Pay Grade: E1 IDA Scale (₹40,000 – ₹1,40,000) + DA, HRA, Medical",
      "Upper Age Limit: 27 Years (General) with GoI relaxations",
      "Disciplines: Electrical, Mechanical, Electronics, Instrumentation, Civil, CS",
      "Check Current Openings at careers.ntpc.co.in for branch-wise intake",
    ],
    statCards: [
      { label: "Pay Scale", value: "₹40k–₹1.40L IDA", tone: "success" },
      { label: "Grade", value: "E1 Executive", tone: "violet" },
      { label: "Selection Basis", value: "Valid GATE Score", tone: "default" },
      { label: "Age Limit", value: "27 Years (Gen)", tone: "default" },
    ],
    data: {
      totalVacancies: 0,
      lastDateToApply: "Check careers.ntpc.co.in",
      payMatrixRange: "E1 Grade IDA (₹40,000–₹1,40,000)",
    },
    extraTabs: [
      makeTab("eligibility", "Eligibility & GATE", "award", 2, [
        {
          id: "ntpc-elig",
          title: "GATE Paper Mapping & Eligibility",
          order: 1,
          visible: true,
          components: [
            {
              type: "data_grid",
              items: [
                { label: "Minimum Degree Marks", value: "65% in B.E./B.Tech (55% for SC/ST/PwBD)" },
                { label: "GATE Requirement", value: "Valid GATE Score in EE / ME / EC / IN / CE / CS" },
                { label: "Emoluments", value: "₹40,000 Basic + IDA + HRA / Company Accommodation + PRP" },
              ],
              visible: true,
            },
          ],
        },
      ]),
    ],
  },
];

function buildDrpeDoc(spec: ExamSeedSpec): DrpeProfileDocument {
  const overviewTab: DrpeTab = makeTab("overview", "Overview", "file-text", 1, [
    {
      id: "overview-hero",
      title: "Recruitment Snapshot",
      order: 1,
      visible: true,
      components: [
        {
          type: "hero",
          title: spec.title,
          subtitle: spec.summary,
          badge: spec.vacancyDisplay,
          highlights: spec.highlights,
          visible: true,
        },
        {
          type: "stat_cards",
          items: spec.statCards,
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
            { label: "Conducting Authority", value: spec.authority },
            { label: "Advertisement / Notice", value: spec.advtNumber },
            { label: "Official Portal", value: spec.portalUrl },
            { label: "Selection Mode", value: spec.examMode },
            { label: "Minimum Qualification", value: spec.qualification },
            {
              label: "Application Fee",
              value: `₹${spec.applicationFeeGen} (Gen/OBC) · ₹${spec.applicationFeeRes} (SC/ST/PwBD/Ex-SM)`,
            },
          ],
          visible: true,
        },
      ],
    },
  ]);

  const docsOrder = spec.extraTabs.length + 2;
  const documentsTab: DrpeTab = makeTab("documents", "Documents & Links", "folder-open", docsOrder, [
    {
      id: "official-links",
      title: "Official Portal & Verification",
      order: 1,
      visible: true,
      components: [
        {
          type: "document_list",
          documents: [
            {
              title: spec.portalName,
              docType: "OFFICIAL_PORTAL",
              url: spec.portalUrl,
              publishedAt: spec.notificationDate ?? "2026-12-02",
              verificationStatus: "VERIFIED",
            },
          ],
          visible: true,
        },
        {
          type: "notice",
          severity: "info",
          title: "Official Verification Note",
          message: `Always verify final vacancy corrigenda, admit cards, and fee rules directly on ${spec.portalUrl}.`,
          visible: true,
        },
      ],
    },
  ]);

  return {
    schemaVersion: "1.0.0",
    profile: {
      recruitmentId: spec.recruitmentId,
      title: spec.title,
      description: spec.summary,
      status: "PUBLISHED",
    },
    layout: {
      tabs: [overviewTab, ...spec.extraTabs, documentsTab],
    },
    data: {
      ...spec.data,
      examSchedule: spec.examDateText,
    },
    sources: [
      {
        id: `src-${spec.slug}`,
        title: spec.portalName,
        url: spec.portalUrl,
        sourceType: "OFFICIAL_PORTAL",
        publishedAt: spec.notificationDate ?? "2026-12-02",
        lastVerifiedAt: "2026-12-02",
        verificationStatus: "VERIFIED",
      },
    ],
    metadata: { importMode: "UPDATE", createdAt: null, updatedAt: null },
  };
}

async function main() {
  const prisma = getPrismaClient();
  const actor = { actorId: "admin-json-batch", actorRole: "SUPER_ADMIN" };
  let updatedCount = 0;

  for (const spec of EXAMS) {
    await prisma.recruitment.update({
      where: { id: spec.recruitmentId },
      data: {
        title: spec.title,
        advtNumber: spec.advtNumber,
        totalVacancies: spec.totalVacancies,
        status: spec.status,
        ...(spec.notificationDate ? { notificationDate: new Date(spec.notificationDate) } : {}),
        ...(spec.applicationStart ? { applicationStart: new Date(spec.applicationStart) } : {}),
        ...(spec.applicationEnd ? { applicationEnd: new Date(spec.applicationEnd) } : {}),
        examDateText: spec.examDateText,
        payLevel: spec.payLevel,
        basicPay: spec.basicPay,
        estimatedGross: spec.estimatedGross,
        estimatedInHand: spec.estimatedInHand,
        applicationFeeGen: spec.applicationFeeGen,
        applicationFeeRes: spec.applicationFeeRes,
        isDemoData: false,
        verificationStatus: "VERIFIED",
        summary: spec.summary,
      },
    });

    const doc = buildDrpeDoc(spec);
    const validation = validateDrpeDocument(doc);
    if (!validation.valid) {
      throw new Error(`Validation failed for ${spec.slug}: ${JSON.stringify(validation.errors)}`);
    }

    const existing = await getDrpeConfigurationByRecruitmentId(spec.recruitmentId);
    const importRes = await importDrpeJson({
      recruitmentId: spec.recruitmentId,
      mode: existing ? "UPDATE" : "CREATE",
      payload: doc,
      filename: `${spec.slug}-official-2026.json`,
      actor,
    });
    if (!importRes.ok) {
      throw new Error(`Import failed for ${spec.slug}: ${JSON.stringify(importRes.errors)}`);
    }

    await transitionDrpeWorkflow({ recruitmentId: spec.recruitmentId, action: "submit_review", actor });
    await transitionDrpeWorkflow({ recruitmentId: spec.recruitmentId, action: "verify", actor });
    await transitionDrpeWorkflow({
      recruitmentId: spec.recruitmentId,
      action: "publish",
      versionId: importRes.version?.id,
      actor,
    });

    updatedCount++;
    console.log(`[${updatedCount}/${EXAMS.length}] Published ${spec.slug} (${spec.vacancyDisplay})`);
  }

  console.log(`ALL ${updatedCount} REMAINING EXAMS UPDATED & PUBLISHED SUCCESSFULLY.`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await getPrismaClient().$disconnect();
  process.exit(1);
});
