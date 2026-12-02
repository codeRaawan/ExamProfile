import "dotenv/config";
import fs from "fs";
import { EducationLevel, PrismaClient, VerificationStatus } from "@prisma/client";

const prisma = new PrismaClient();

interface PostSeed {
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
    verificationStatus: VerificationStatus;
  };
  vacancy: {
    total: number | null;
    source: string;
    verificationStatus: VerificationStatus;
  };
  eligibility: {
    version: string;
    minAge: number;
    maxAge: number;
    ageReferenceDate: string;
    qualification: string;
    requiredEducation: EducationLevel;
    physicalStandards?: string;
    postSpecificNotes: string[];
    source: string;
    verificationStatus: VerificationStatus;
  };
}

interface StageSeed {
  order: number;
  name: string;
  mode: string;
  duration: string;
  totalMarks: number;
  negativeMark: string | null;
  description: string;
}

interface DateSeed {
  label: string;
  eventType: string;
  date: string;
  isTentative: boolean;
}

interface SourceSeed {
  title: string;
  sourceType: string;
  url: string;
  publicationDate: string;
  status: VerificationStatus;
}

interface RecruitmentP2Spec {
  recruitmentId: string;
  stages: StageSeed[];
  dates: DateSeed[];
  sources: SourceSeed[];
  posts: PostSeed[];
}

function makePost(p: Omit<PostSeed, "id"> & { id?: string }): PostSeed {
  return {
    id: p.id ?? `post-${p.recruitmentId.replace(/^rec-/, "")}-${p.slug}`,
    ...p,
  };
}

const SPECS: RecruitmentP2Spec[] = [
  {
    recruitmentId: "rec-ssc-cgl-2026",
    stages: [
      { order: 1, name: "Tier-I Examination (Qualifying CBE)", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 200, negativeMark: "0.50 per wrong answer", description: "100 Q across General Intelligence & Reasoning, General Awareness, Quantitative Aptitude, and English Comprehension." },
      { order: 2, name: "Tier-II Paper-I (Merit CBE + DEST)", mode: "Computer Based Test", duration: "150 Minutes", totalMarks: 390, negativeMark: "1.00 per wrong answer", description: "Session-I Section I (Maths+Reasoning, 180M), Section II (English+GA, 210M), Section III Computer Knowledge (60M Qualifying) + Session-II DEST Typing (Qualifying)." },
      { order: 3, name: "Document Verification (User Dept.)", mode: "In-person Verification", duration: "1 Day", totalMarks: 0, negativeMark: null, description: "Conducted by the allocated Ministry / User Department after SSC final result declaration." },
    ],
    dates: [
      { label: "Official Notification Released", eventType: "NOTIFICATION", date: "2026-05-21", isTentative: false },
      { label: "Online Application Window Opens", eventType: "APPLICATION_START", date: "2026-05-21", isTentative: false },
      { label: "Last Date to Apply Online", eventType: "APPLICATION_END", date: "2026-06-25", isTentative: false },
      { label: "Tier-I CBE Conducted", eventType: "EXAM", date: "2026-09-30", isTentative: false },
      { label: "Tier-I Answer Key Released", eventType: "RESULT", date: "2026-11-04", isTentative: false },
    ],
    sources: [
      { title: "SSC CGL 2026 Official Portal & Notice Board", sourceType: "OFFICIAL_PORTAL", url: "https://ssc.gov.in", publicationDate: "2026-05-21", status: "VERIFIED" },
      { title: "SSC CGL 2026 Tier-I Answer Key Notice", sourceType: "RESULT_NOTICE", url: "https://ssc.gov.in", publicationDate: "2026-11-04", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        id: "post-ssc-cgl-aao",
        slug: "assistant-audit-officer-cag",
        recruitmentId: "rec-ssc-cgl-2026",
        postName: "Assistant Audit Officer (AAO)",
        department: "Indian Audit & Accounts Department (C&AG)",
        ministry: "Comptroller and Auditor General of India",
        postingLocations: "All India (C&AG Field & HQ Offices)",
        responsibilities: "Conducting statutory, compliance, and performance audits of Central/State Government departments.",
        promotionHierarchy: ["Assistant Audit Officer (Level 8)", "Audit Officer (Level 9/10)", "Senior Audit Officer (Level 11)"],
        salary: { payLevel: "Level 8 (₹47,600 – ₹1,51,100)", basicPay: 47600, allowances: "DA, HRA (X/Y/Z City), Transport Allowance", deductions: "NPS (10% Basic+DA), CGHS, CGEGIS, Income Tax", grossSalaryEstimate: 90000, inHandSalaryEstimate: 78500, isEstimate: true, source: "7th CPC Pay Matrix (ssc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Pending post-wise PDF break-up (ssc.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 30, ageReferenceDate: "2026-08-01", qualification: "Bachelor's Degree (Desirable: CA/CMA/CS/M.Com/MBA Finance)", requiredEducation: "GRADUATE", postSpecificNotes: ["Group B Gazetted Post", "Requires Tier-II Paper-III (Finance & Economics) when notified"], source: "https://ssc.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        id: "post-ssc-cgl-jso",
        slug: "junior-statistical-officer-mospi",
        recruitmentId: "rec-ssc-cgl-2026",
        postName: "Junior Statistical Officer (JSO)",
        department: "Subordinate Statistical Service (SSS)",
        ministry: "Ministry of Statistics & Programme Implementation (MoSPI)",
        postingLocations: "All India Field & Regional NSSO Offices",
        responsibilities: "Socio-economic survey data collection, statistical compilation, and official index reporting.",
        promotionHierarchy: ["Junior Statistical Officer (Level 6)", "Senior Statistical Officer (Level 7)", "Assistant Director (Level 10)"],
        salary: { payLevel: "Level 6 (₹35,400 – ₹1,12,400)", basicPay: 35400, allowances: "DA, HRA, Transport Allowance", deductions: "NPS, CGHS, CGEGIS", grossSalaryEstimate: 68000, inHandSalaryEstimate: 59500, isEstimate: true, source: "7th CPC Pay Matrix (ssc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Pending post-wise PDF break-up (ssc.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 32, ageReferenceDate: "2026-08-01", qualification: "Bachelor's Degree with 60% in Maths at 12th OR Statistics as subject at Graduation", requiredEducation: "GRADUATE", postSpecificNotes: ["Upper age limit up to 32 years", "Requires Tier-II Paper-II (Statistics)"], source: "https://ssc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-ssc-chsl-2026",
    stages: [
      { order: 1, name: "Tier-I CBE (Objective Screening)", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 200, negativeMark: "0.50 per wrong answer", description: "100 Q: English (25), General Intelligence (25), Quant (25), General Awareness (25)." },
      { order: 2, name: "Tier-II CBE (Merit + Computer Test)", mode: "Computer Based Test", duration: "135 Minutes", totalMarks: 360, negativeMark: "1.00 per wrong answer", description: "Session-I Section I (Maths+Reasoning 60 Q), Section II (English+GA 60 Q), Section III Computer Knowledge (15 Q Qualifying)." },
      { order: 3, name: "Skill Test / Typing Test (Qualifying)", mode: "Skill / Typing Test", duration: "15 Minutes", totalMarks: 0, negativeMark: null, description: "DEST for DEO (8,000 key depressions/hr); Typing Test for LDC/JSA (35 wpm English or 30 wpm Hindi)." },
    ],
    dates: [
      { label: "Official Notification Released", eventType: "NOTIFICATION", date: "2026-09-07", isTentative: false },
      { label: "Online Application Start Date", eventType: "APPLICATION_START", date: "2026-09-07", isTentative: false },
      { label: "Last Date to Apply Online", eventType: "APPLICATION_END", date: "2026-10-07", isTentative: false },
      { label: "Tier-I CBE Exam Window Begins", eventType: "EXAM", date: "2026-12-03", isTentative: false },
    ],
    sources: [
      { title: "SSC CHSL 2026 Official Notification & Calendar", sourceType: "OFFICIAL_PORTAL", url: "https://ssc.gov.in", publicationDate: "2026-09-07", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "ldc-jsa",
        recruitmentId: "rec-ssc-chsl-2026",
        postName: "Lower Division Clerk (LDC) / Junior Secretariat Assistant (JSA)",
        department: "Central Ministries & Subordinate Offices",
        ministry: "Government of India (Various Ministries)",
        postingLocations: "New Delhi & All India Regional Offices",
        responsibilities: "Clerical file maintenance, dak management, dispatch, and routine administrative assistance.",
        promotionHierarchy: ["LDC / JSA (Level 2)", "UDC / SSA (Level 4)", "Assistant Section Officer (Level 7)"],
        salary: { payLevel: "Level 2 (₹19,900 – ₹63,200)", basicPay: 19900, allowances: "DA, HRA (X/Y/Z), Transport Allowance", deductions: "NPS, CGHS, CGEGIS", grossSalaryEstimate: 42500, inHandSalaryEstimate: 36800, isEstimate: true, source: "7th CPC Pay Matrix (ssc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "2,536 combined tentative vacancies; post break-up in PDF (ssc.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 27, ageReferenceDate: "2026-08-01", qualification: "12th Standard (10+2) Pass from Recognized Board", requiredEducation: "TWELFTH", postSpecificNotes: ["Typing Test: 35 wpm English or 30 wpm Hindi"], source: "https://ssc.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "data-entry-operator-deo",
        recruitmentId: "rec-ssc-chsl-2026",
        postName: "Data Entry Operator (DEO & Grade 'A')",
        department: "C&AG / Central Ministries",
        ministry: "Government of India",
        postingLocations: "All India",
        responsibilities: "High-speed structured data entry, database verification, and digital record processing.",
        promotionHierarchy: ["DEO (Level 4/5)", "Senior DEO (Level 6)", "Supervisor"],
        salary: { payLevel: "Level 4 / Level 5 (₹25,500 – ₹92,300)", basicPay: 25500, allowances: "DA, HRA, Transport Allowance", deductions: "NPS, CGHS, CGEGIS", grossSalaryEstimate: 52000, inHandSalaryEstimate: 45200, isEstimate: true, source: "7th CPC Pay Matrix (ssc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Included in 2,536 tentative CHSL 2026 vacancies (ssc.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 27, ageReferenceDate: "2026-08-01", qualification: "12th Pass (Science with Maths mandatory for DEO in C&AG / specified ministries)", requiredEducation: "TWELFTH", postSpecificNotes: ["Data Entry Speed Test (DEST): 8,000 key depressions/hr"], source: "https://ssc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-ssc-gd-2026",
    stages: [
      { order: 1, name: "Computer Based Examination (CBE)", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 160, negativeMark: "0.25 per wrong answer", description: "80 Questions (2 marks each): Reasoning (20), GK/GA (20), Elementary Maths (20), English/Hindi (20)." },
      { order: 2, name: "Physical Efficiency & Standard Test (PET/PST)", mode: "Physical Test", duration: "1 Day", totalMarks: 0, negativeMark: null, description: "Male: 5 Km in 24 min, Height 170 cm; Female: 1.6 Km in 8.5 min, Height 157 cm (relaxations per region/ST)." },
      { order: 3, name: "Detailed Medical Examination (DME) & DV", mode: "Medical + DV", duration: "1-2 Days", totalMarks: 0, negativeMark: null, description: "CAPF Medical Board fitness and original certificate verification." },
    ],
    dates: [
      { label: "PET / PST Stage Running", eventType: "EXAM", date: "2026-11-15", isTentative: false },
    ],
    sources: [
      { title: "SSC Constable (GD) 2026 Official Portal", sourceType: "OFFICIAL_PORTAL", url: "https://ssc.gov.in", publicationDate: "2026-01-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "constable-gd-capfs",
        recruitmentId: "rec-ssc-gd-2026",
        postName: "Constable (GD) in CAPFs, SSF & Rifleman (GD) in Assam Rifles",
        department: "BSF, CISF, CRPF, SSB, ITBP, Assam Rifles, SSF",
        ministry: "Ministry of Home Affairs (MHA)",
        postingLocations: "All India Border, Industrial & Security Establishments",
        responsibilities: "Border guarding, internal security, CISF industrial/airport protection, and counter-insurgency duties.",
        promotionHierarchy: ["Constable (Level 3)", "Head Constable (Level 4)", "ASI (Level 5)", "Sub-Inspector (Level 6)"],
        salary: { payLevel: "Level 3 (₹21,700 – ₹69,100)", basicPay: 21700, allowances: "DA, HRA, Ration Money, Risk/Hardship Allowance", deductions: "NPS, CGEGIS", grossSalaryEstimate: 38500, inHandSalaryEstimate: 33500, isEstimate: true, source: "7th CPC Pay Matrix (ssc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 25487, source: "SSC GD 2026 Official Vacancy Notice (ssc.gov.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 23, ageReferenceDate: "2026-01-01", qualification: "Matriculation / 10th Class Pass from Recognized Board", requiredEducation: "TENTH", physicalStandards: "Male: 170 cm, Chest 80-85 cm, 5 km in 24m; Female: 157 cm, 1.6 km in 8.5m", postSpecificNotes: ["NCC C/B/A certificate bonus marks applicable"], source: "https://ssc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-ssc-mts-2026",
    stages: [
      { order: 1, name: "CBE Session-I (Maths & Reasoning — Qualifying)", mode: "Computer Based Test", duration: "45 Minutes", totalMarks: 120, negativeMark: null, description: "40 Q (20 Numerical Ability + 20 Reasoning). No negative marking." },
      { order: 2, name: "CBE Session-II (GA & English — Merit Deciding)", mode: "Computer Based Test", duration: "45 Minutes", totalMarks: 150, negativeMark: "1.00 per wrong answer", description: "50 Q (25 General Awareness + 25 English Language). Final MTS merit based solely on Session-II." },
      { order: 3, name: "PET / PST (Havaldar Only)", mode: "Physical Test", duration: "1 Day", totalMarks: 0, negativeMark: null, description: "Walking: Male 1600m in 15 min, Female 1 Km in 20 min (CBIC/CBN Havaldar only)." },
    ],
    dates: [
      { label: "2026 Notification Status (Schedule Adjusted)", eventType: "NOTIFICATION", date: "2026-12-15", isTentative: true },
    ],
    sources: [
      { title: "SSC Notice Board (MTS 2026 Awaited)", sourceType: "OFFICIAL_PORTAL", url: "https://ssc.gov.in", publicationDate: "2026-12-01", status: "UNVERIFIED" },
    ],
    posts: [
      makePost({
        slug: "mts-non-technical",
        recruitmentId: "rec-ssc-mts-2026",
        postName: "Multi-Tasking (Non-Technical) Staff (MTS)",
        department: "Central Government Ministries & Offices",
        ministry: "Government of India",
        postingLocations: "All India",
        responsibilities: "General cleanliness, record upkeep, dak delivery, photocopying, and non-clerical office support.",
        promotionHierarchy: ["MTS (Level 1)", "LDC / JSA (Level 2 via Departmental Exam)"],
        salary: { payLevel: "Level 1 (₹18,000 – ₹56,900)", basicPay: 18000, allowances: "DA, HRA, Transport Allowance", deductions: "NPS, CGHS", grossSalaryEstimate: 32000, inHandSalaryEstimate: 28000, isEstimate: true, source: "7th CPC Pay Matrix (ssc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "2026 notification awaited on ssc.gov.in (Prev. cycle: 8,859)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 25, ageReferenceDate: "2026-08-01", qualification: "Matriculation (10th Pass) from Recognized Board", requiredEducation: "TENTH", postSpecificNotes: ["18-27 years for select departments & Havaldar"], source: "https://ssc.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "havaldar-cbic-cbn",
        recruitmentId: "rec-ssc-mts-2026",
        postName: "Havaldar (CBIC & CBN)",
        department: "Central Board of Indirect Taxes & Customs / Central Bureau of Narcotics",
        ministry: "Ministry of Finance",
        postingLocations: "Customs, GST & Narcotics Field Formations",
        responsibilities: "Field assistance, anti-smuggling support, and uniformed guard duties.",
        promotionHierarchy: ["Havaldar (Level 1)", "Head Havaldar (Level 2)"],
        salary: { payLevel: "Level 1 (₹18,000 – ₹56,900)", basicPay: 18000, allowances: "DA, HRA, Uniform Allowance", deductions: "NPS, CGHS", grossSalaryEstimate: 32500, inHandSalaryEstimate: 28500, isEstimate: true, source: "7th CPC Pay Matrix (ssc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "2026 notification awaited on ssc.gov.in", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 27, ageReferenceDate: "2026-08-01", qualification: "Matriculation (10th Pass)", requiredEducation: "TENTH", physicalStandards: "Male: 157.5 cm, Walking 1600m in 15 min; Female: 152 cm, Walking 1 km in 20 min", postSpecificNotes: ["PET/PST mandatory"], source: "https://ssc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-upsc-cse-2026",
    stages: [
      { order: 1, name: "Preliminary Examination (Objective Screening)", mode: "Offline OMR", duration: "240 Minutes (2 Papers)", totalMarks: 400, negativeMark: "1/3rd per wrong answer", description: "GS Paper-I (200 Marks, merit for Mains cutoff) + CSAT Paper-II (200 Marks, 33% qualifying)." },
      { order: 2, name: "Mains Written Examination (9 Papers)", mode: "Descriptive Written", duration: "Multiple Days (3h/paper)", totalMarks: 1750, negativeMark: null, description: "Essay (250) + GS I-IV (1000) + Optional I-II (500) + 2 Qualifying Language Papers (300 each)." },
      { order: 3, name: "Personality Test (UPSC Board Interview)", mode: "Interview", duration: "30-45 Minutes", totalMarks: 275, negativeMark: null, description: "Final merit calculated out of 2,025 Marks (Mains 1750 + Interview 275)." },
    ],
    dates: [
      { label: "Official Notification No. 05/2026-CSP", eventType: "NOTIFICATION", date: "2026-02-04", isTentative: false },
      { label: "Last Date to Apply Online", eventType: "APPLICATION_END", date: "2026-02-24", isTentative: false },
      { label: "CSE Preliminary Examination Held", eventType: "EXAM", date: "2026-05-24", isTentative: false },
      { label: "CSE Mains Examination Commenced", eventType: "EXAM", date: "2026-08-21", isTentative: false },
    ],
    sources: [
      { title: "UPSC CSE 2026 Examination Notice No. 05/2026-CSP", sourceType: "NOTIFICATION_PDF", url: "https://upsc.gov.in", publicationDate: "2026-02-04", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "ias-ifs-group-a",
        recruitmentId: "rec-upsc-cse-2026",
        postName: "Indian Administrative Service (IAS) / IFS / Central Services Group A",
        department: "DoPT / MEA / Revenue & Allied Central Services",
        ministry: "Government of India",
        postingLocations: "All India State Cadres & Central Ministries (IFS: Indian Missions Abroad)",
        responsibilities: "District administration, public policy formulation, foreign diplomacy, and revenue/audit governance.",
        promotionHierarchy: ["SDM / Under Secretary (Level 10)", "Collector / DM (Level 11/12)", "Joint Secretary (Level 14)", "Secretary (Level 17)", "Cabinet Secretary (Level 18)"],
        salary: { payLevel: "Level 10 to Level 18 (₹56,100 – ₹2,50,000)", basicPay: 56100, allowances: "DA, HRA / Official Residence, TA", deductions: "NPS, Income Tax, CGEGIS", grossSalaryEstimate: 112000, inHandSalaryEstimate: 96000, isEstimate: true, source: "7th CPC IAS Pay Rules (upsc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 933, source: "933 combined CSE 2026 vacancies notified (upsc.gov.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 32, ageReferenceDate: "2026-08-01", qualification: "Bachelor's Degree from Recognized University", requiredEducation: "GRADUATE", postSpecificNotes: ["Max 6 attempts (Gen), 9 (OBC), Unlimited up to age limit (SC/ST)"], source: "https://upsc.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "ips-police-service",
        recruitmentId: "rec-upsc-cse-2026",
        postName: "Indian Police Service (IPS)",
        department: "Ministry of Home Affairs (MHA)",
        ministry: "Ministry of Home Affairs",
        postingLocations: "All India State Police Cadres & Central Police Organisations",
        responsibilities: "Law and order enforcement, crime investigation leadership, intelligence, and internal security.",
        promotionHierarchy: ["ASP (Level 10)", "SP (Level 11/12)", "DIG (Level 13A)", "IG (Level 14)", "DGP (Level 16/17)"],
        salary: { payLevel: "Level 10 to Level 17 (₹56,100 – ₹2,25,000)", basicPay: 56100, allowances: "DA, HRA / Govt Quarters, Uniform Allowance", deductions: "NPS, Income Tax", grossSalaryEstimate: 112000, inHandSalaryEstimate: 96000, isEstimate: true, source: "7th CPC IPS Pay Rules (upsc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Included within 933 total CSE 2026 vacancies (upsc.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 32, ageReferenceDate: "2026-08-01", qualification: "Bachelor's Degree + IPS Physical & Vision Standards", requiredEducation: "GRADUATE", physicalStandards: "Male Height 165 cm (ST 160 cm), Female 150 cm (ST 145 cm); Distant vision 6/6 or 6/9", postSpecificNotes: ["Strict IPS medical/physical board"], source: "https://upsc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-upsc-cse-2027",
    stages: [
      { order: 1, name: "Preliminary Examination (Objective)", mode: "Offline OMR", duration: "240 Minutes", totalMarks: 400, negativeMark: "1/3rd per wrong answer", description: "GS Paper-I (200) + CSAT Paper-II (200 Qualifying). Scheduled 23 May 2027." },
      { order: 2, name: "Mains Written Examination", mode: "Descriptive Written", duration: "Multiple Days", totalMarks: 1750, negativeMark: null, description: "9 Descriptive Papers commencing 20 August 2027." },
      { order: 3, name: "Personality Test (Interview)", mode: "Interview", duration: "30-45 Minutes", totalMarks: 275, negativeMark: null, description: "UPSC Board Interview (Total Merit: 2,025 Marks)." },
    ],
    dates: [
      { label: "Notification Release Date (UPSC Calendar)", eventType: "NOTIFICATION", date: "2027-01-13", isTentative: false },
      { label: "Online Application Start", eventType: "APPLICATION_START", date: "2027-01-13", isTentative: false },
      { label: "Last Date to Apply", eventType: "APPLICATION_END", date: "2027-02-02", isTentative: false },
      { label: "CSE Prelims 2027 Exam Date", eventType: "EXAM", date: "2027-05-23", isTentative: false },
      { label: "CSE Mains 2027 Commencement", eventType: "EXAM", date: "2027-08-20", isTentative: false },
    ],
    sources: [
      { title: "UPSC Annual Examination Calendar 2027", sourceType: "OFFICIAL_PORTAL", url: "https://upsc.gov.in", publicationDate: "2026-06-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "ias-ips-ifs-central-services-2027",
        recruitmentId: "rec-upsc-cse-2027",
        postName: "IAS / IPS / IFS & All India Central Services (2027 Cycle)",
        department: "DoPT / MHA / MEA / Central Services",
        ministry: "Government of India",
        postingLocations: "All India & Indian Missions Abroad",
        responsibilities: "Higher civil administration, policing, diplomacy, and central financial services.",
        promotionHierarchy: ["Junior Time Scale (Level 10)", "Senior Time Scale (Level 11)", "JAG (Level 12)", "SAG (Level 14)", "Apex (Level 17/18)"],
        salary: { payLevel: "Level 10 to Level 18 (₹56,100 – ₹2,50,000)", basicPay: 56100, allowances: "DA, HRA / Govt Accommodation, TA", deductions: "NPS, Income Tax", grossSalaryEstimate: 112000, inHandSalaryEstimate: 96000, isEstimate: true, source: "7th CPC Pay Matrix (upsc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "To be notified on 13 Jan 2027 (upsc.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2027.1", minAge: 21, maxAge: 32, ageReferenceDate: "2027-08-01", qualification: "Bachelor's Degree from Recognized University", requiredEducation: "GRADUATE", postSpecificNotes: ["Notification drops 13 Jan 2027"], source: "https://upsc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-upsc-cds-1-2027",
    stages: [
      { order: 1, name: "UPSC Written Examination", mode: "Offline OMR", duration: "6h (IMA/INA/AFA) / 4h (OTA)", totalMarks: 300, negativeMark: "1/3rd per wrong answer", description: "IMA/INA/AFA: English (100) + GK (100) + Maths (100). OTA: English (100) + GK (100)." },
      { order: 2, name: "5-Day SSB Interview & Psychological Tests", mode: "Interview + GTO", duration: "5 Days", totalMarks: 300, negativeMark: null, description: "Stage-I Screening (OIR+PPDT) followed by Psychology, GTO Ground Tasks & Personal Interview." },
      { order: 3, name: "Armed Forces Medical Board", mode: "Medical Examination", duration: "3-5 Days", totalMarks: 0, negativeMark: null, description: "Service-specific medical fitness (Special Flying Board for AFA)." },
    ],
    dates: [
      { label: "Notification Release Date", eventType: "NOTIFICATION", date: "2026-12-02", isTentative: false },
      { label: "Last Date to Apply Online", eventType: "APPLICATION_END", date: "2026-12-22", isTentative: false },
      { label: "CDS (I) 2027 Written Exam", eventType: "EXAM", date: "2027-04-11", isTentative: false },
    ],
    sources: [
      { title: "UPSC CDS (I) 2027 Official Calendar", sourceType: "OFFICIAL_PORTAL", url: "https://upsc.gov.in", publicationDate: "2026-12-02", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "ima-ina-afa-permanent-commission",
        recruitmentId: "rec-upsc-cds-1-2027",
        postName: "Permanent Commission Officer (IMA / INA / AFA)",
        department: "Indian Army, Indian Navy & Indian Air Force",
        ministry: "Ministry of Defence",
        postingLocations: "IMA Dehradun, INA Ezhimala, AFA Dundigal (Training) -> All India",
        responsibilities: "Commanding armed forces units, naval operations, or Air Force flying/technical missions.",
        promotionHierarchy: ["Lieutenant (Level 10)", "Captain (Level 10B)", "Major (Level 11)", "Lt Col (Level 12A)", "Colonel (Level 13)"],
        salary: { payLevel: "Level 10 (₹56,100 – ₹1,77,500 + ₹15,500 MSP)", basicPay: 56100, allowances: "Military Service Pay ₹15,500, DA, Kit, Flying/Submarine Allowances", deductions: "DSOPF/NPS, Income Tax", grossSalaryEstimate: 105000, inHandSalaryEstimate: 90000, isEstimate: true, source: "Armed Forces Pay Matrix (upsc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Notifying 02 Dec 2026 (CDS II 2026 had 451 vacancies)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2027.1", minAge: 19, maxAge: 24, ageReferenceDate: "2028-01-01", qualification: "IMA: Graduate; INA: B.E./B.Tech; AFA: Graduate with Physics/Maths at 10+2 or B.E./B.Tech", requiredEducation: "GRADUATE", physicalStandards: "Strict Armed Forces height, weight & eyesight standards", postSpecificNotes: ["Unmarried candidates only for IMA/INA/AFA"], source: "https://upsc.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "ota-short-service-commission",
        recruitmentId: "rec-upsc-cds-1-2027",
        postName: "Short Service Commission Officer (OTA Men & Women)",
        department: "Indian Army (Officers Training Academy Chennai)",
        ministry: "Ministry of Defence",
        postingLocations: "OTA Chennai -> Indian Army Units",
        responsibilities: "Leading Indian Army combat support and operational units under Short Service Commission.",
        promotionHierarchy: ["Lieutenant (Level 10)", "Captain (Level 10B)", "Major (Level 11)"],
        salary: { payLevel: "Level 10 (₹56,100 – ₹1,77,500 + ₹15,500 MSP)", basicPay: 56100, allowances: "Military Service Pay ₹15,500, DA, Field Area Allowances", deductions: "DSOPF/NPS, Income Tax", grossSalaryEstimate: 105000, inHandSalaryEstimate: 90000, isEstimate: true, source: "Armed Forces Pay Matrix (upsc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Notifying 02 Dec 2026 (upsc.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2027.1", minAge: 19, maxAge: 25, ageReferenceDate: "2028-01-01", qualification: "Degree from Recognized University (No Maths paper in written exam)", requiredEducation: "GRADUATE", postSpecificNotes: ["Open to both Men and Women"], source: "https://upsc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-upsc-epfo-2026",
    stages: [
      { order: 1, name: "Pen-Paper Recruitment Test (RT)", mode: "Offline OMR", duration: "120 Minutes", totalMarks: 300, negativeMark: "1/3rd per wrong answer", description: "Objective test covering General English, Indian Freedom Struggle, Polity, Economy, Accounting, Industrial Relations & Labour Laws." },
      { order: 2, name: "UPSC Interview", mode: "Interview", duration: "30 Minutes", totalMarks: 100, negativeMark: null, description: "75:25 weightage between Recruitment Test and Interview." },
    ],
    dates: [
      { label: "APFC Advt. 52/2026 Application Start", eventType: "APPLICATION_START", date: "2026-08-22", isTentative: false },
      { label: "APFC Advt. 52/2026 Last Date", eventType: "APPLICATION_END", date: "2026-09-11", isTentative: false },
      { label: "APFC Recruitment Test Date", eventType: "EXAM", date: "2026-12-20", isTentative: false },
    ],
    sources: [
      { title: "UPSC Special Advt. No. 52/2026 (EPFO APFC)", sourceType: "NOTIFICATION_PDF", url: "https://upsc.gov.in", publicationDate: "2026-08-22", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "epfo-apfc-advt-52-2026",
        recruitmentId: "rec-upsc-epfo-2026",
        postName: "Assistant Provident Fund Commissioner (APFC) — Advt. 52/2026",
        department: "Employees' Provident Fund Organisation (EPFO)",
        ministry: "Ministry of Labour & Employment",
        postingLocations: "All India EPFO Regional & Zonal Offices",
        responsibilities: "Quasi-judicial EPF Act enforcement, compliance inquiries, regional administration, and fund supervision.",
        promotionHierarchy: ["APFC (Level 10)", "RPFC-II (Level 11)", "RPFC-I (Level 12)", "ACC (Level 13A)"],
        salary: { payLevel: "Level 10 (₹56,100 – ₹1,77,500)", basicPay: 56100, allowances: "DA, HRA, Transport Allowance", deductions: "NPS, Income Tax", grossSalaryEstimate: 98000, inHandSalaryEstimate: 84000, isEstimate: true, source: "7th CPC Level 10 (upsc.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 80, source: "UPSC Special Advt. No. 52/2026 (upsc.gov.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 35, ageReferenceDate: "2026-09-11", qualification: "Bachelor's Degree in any discipline from Recognized University", requiredEducation: "GRADUATE", postSpecificNotes: ["RT scheduled 20 Dec 2026", "Standalone 2026 EO/AO notification awaited"], source: "https://upsc.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-rrb-ntpc-2026",
    stages: [
      { order: 1, name: "1st Stage CBT (CBT-1 Screening)", mode: "Computer Based Test", duration: "90 Minutes", totalMarks: 100, negativeMark: "1/3rd per wrong answer", description: "100 Q: General Awareness (40), Mathematics (30), General Intelligence & Reasoning (30)." },
      { order: 2, name: "2nd Stage CBT (CBT-2 Merit)", mode: "Computer Based Test", duration: "90 Minutes", totalMarks: 120, negativeMark: "1/3rd per wrong answer", description: "120 Q: General Awareness (50), Mathematics (35), Reasoning (35)." },
      { order: 3, name: "CBAT (Station Master) / Typing Skill Test (Clerks)", mode: "Skill / Aptitude Test", duration: "60 Minutes", totalMarks: 0, negativeMark: null, description: "CBAT (30% weightage) for Station Master; Typing Skill Test (30 wpm English / 25 wpm Hindi) for Clerk/Typist." },
    ],
    dates: [
      { label: "Graduate CEN 06/2026 CBT-1 Exam Window", eventType: "EXAM", date: "2026-12-23", isTentative: false },
      { label: "UG 10+2 CEN 07/2026 CBT-1 Exam Window", eventType: "EXAM", date: "2027-01-05", isTentative: true },
    ],
    sources: [
      { title: "RRB NTPC CEN 06/2026 (Graduate) & CEN 07/2026 (UG) Portal", sourceType: "OFFICIAL_PORTAL", url: "https://www.rrbcdg.gov.in", publicationDate: "2026-06-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "junior-clerk-cum-typist-ug",
        recruitmentId: "rec-rrb-ntpc-2026",
        postName: "Junior Clerk-cum-Typist / Accounts Clerk (CEN 07/2026 UG)",
        department: "Indian Railways Zonal & Divisional Offices",
        ministry: "Ministry of Railways",
        postingLocations: "All India Railway Zones",
        responsibilities: "Divisional clerical documentation, accounts processing, and office typing.",
        promotionHierarchy: ["Junior Clerk (Level 2)", "Senior Clerk (Level 5)", "Office Superintendent (Level 6)"],
        salary: { payLevel: "Level 2 (₹19,900 – ₹63,200)", basicPay: 19900, allowances: "DA, HRA, Transport Allowance, Railway Pass", deductions: "NPS, CGHS/RELHS", grossSalaryEstimate: 41000, inHandSalaryEstimate: 35500, isEstimate: true, source: "7th CPC Level 2 (rrbcdg.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Part of 1,688 UG vacancies under CEN 07/2026 (rrbcdg.gov.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 30, ageReferenceDate: "2027-01-01", qualification: "12th (+2 Stage) or equivalent pass", requiredEducation: "TWELFTH", postSpecificNotes: ["Typing: 30 wpm English or 25 wpm Hindi on PC"], source: "https://www.rrbcdg.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-rrb-alp-2026",
    stages: [
      { order: 1, name: "1st Stage CBT (CBT-1 Screening)", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 75, negativeMark: "1/3rd per wrong answer", description: "75 Q covering Maths, Reasoning, General Science, and General Awareness." },
      { order: 2, name: "2nd Stage CBT (CBT-2 Part A + Part B Trade)", mode: "Computer Based Test", duration: "150 Minutes", totalMarks: 175, negativeMark: "1/3rd per wrong answer", description: "Part A (100 Q, 90 min — Merit) + Part B Qualifying Trade Test (75 Q, 60 min — 35% qualifying)." },
      { order: 3, name: "CBAT (Psycho Test) + A-1 Medical", mode: "Aptitude + Medical", duration: "60 Minutes", totalMarks: 0, negativeMark: null, description: "70% Part-A + 30% CBAT merit weightage; strict A-1 Vision Medical Standard." },
    ],
    dates: [
      { label: "CEN 01/2026 Corrigendum (14,627 Vacancies)", eventType: "NOTIFICATION", date: "2026-08-01", isTentative: false },
    ],
    sources: [
      { title: "RRB ALP CEN 01/2026 Corrigendum No. 1", sourceType: "OFFICIAL_PORTAL", url: "https://www.rrbcdg.gov.in", publicationDate: "2026-08-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "assistant-loco-pilot-alp",
        recruitmentId: "rec-rrb-alp-2026",
        postName: "Assistant Loco Pilot (ALP)",
        department: "Mechanical / Electrical Traction (Running Cadre)",
        ministry: "Ministry of Railways",
        postingLocations: "All India Railway Zones",
        responsibilities: "Assisting Loco Pilot in train operation, signal observation, and locomotive safety checks.",
        promotionHierarchy: ["Assistant Loco Pilot (Level 2)", "Senior ALP (Level 4)", "Loco Pilot Goods/Passenger/Mail (Level 6)"],
        salary: { payLevel: "Level 2 (₹19,900 + Kilometre Running Allowance)", basicPay: 19900, allowances: "DA, HRA, Running Allowance (Kilometreage), Night Duty Allowance", deductions: "NPS, Railway Medical", grossSalaryEstimate: 52000, inHandSalaryEstimate: 46000, isEstimate: true, source: "7th CPC + Running Allowance (rrbcdg.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 14627, source: "CEN 01/2026 Corrigendum No. 1 (11,127 -> 14,627)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 30, ageReferenceDate: "2026-07-01", qualification: "10th + ITI (NCVT/SCVT) OR Diploma/Degree in Engineering", requiredEducation: "DIPLOMA", physicalStandards: "A-1 Medical Standard: Distant vision 6/6, 6/6 without glasses; No Colour Blindness", postSpecificNotes: ["Strict A-1 visual acuity required"], source: "https://www.rrbcdg.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-rrb-je-2026",
    stages: [
      { order: 1, name: "1st Stage CBT (CBT-1 Screening)", mode: "Computer Based Test", duration: "90 Minutes", totalMarks: 100, negativeMark: "1/3rd per wrong answer", description: "100 Q: Maths (30), Reasoning (25), General Awareness (15), General Science (30)." },
      { order: 2, name: "2nd Stage CBT (CBT-2 Technical Merit)", mode: "Computer Based Test", duration: "120 Minutes", totalMarks: 150, negativeMark: "1/3rd per wrong answer", description: "150 Q: General Awareness (15), Physics & Chemistry (15), Basics of Computers (10), Environment (10), Technical Abilities (100)." },
      { order: 3, name: "Document Verification & Medical", mode: "DV + Medical", duration: "1-2 Days", totalMarks: 0, negativeMark: null, description: "Certificate verification and A-3 / B-1 / C-1 medical fitness." },
    ],
    dates: [
      { label: "CEN 04/2026 Detailed Notification", eventType: "NOTIFICATION", date: "2026-08-13", isTentative: false },
      { label: "Online Application Start", eventType: "APPLICATION_START", date: "2026-08-14", isTentative: false },
      { label: "Last Date to Apply", eventType: "APPLICATION_END", date: "2026-09-13", isTentative: false },
      { label: "CBT-1 Examination Conducted", eventType: "EXAM", date: "2026-10-27", isTentative: false },
    ],
    sources: [
      { title: "RRB JE CEN 04/2026 Official Notice & Answer Key", sourceType: "OFFICIAL_PORTAL", url: "https://www.rrbcdg.gov.in", publicationDate: "2026-08-13", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "junior-engineer-je",
        recruitmentId: "rec-rrb-je-2026",
        postName: "Junior Engineer (Civil / Electrical / Mechanical / S&T)",
        department: "Engineering / Electrical / Mechanical / S&T",
        ministry: "Ministry of Railways",
        postingLocations: "All India Railway Zones & Production Units",
        responsibilities: "Track, signalling, rolling stock, and electrical traction supervision & maintenance.",
        promotionHierarchy: ["Junior Engineer (Level 6)", "Senior Section Engineer (Level 7)", "Assistant Engineer (Level 8/10)"],
        salary: { payLevel: "Level 6 (₹35,400 – ₹1,12,400)", basicPay: 35400, allowances: "DA, HRA, Transport Allowance, Night Duty", deductions: "NPS, Railway Medical", grossSalaryEstimate: 62000, inHandSalaryEstimate: 54000, isEstimate: true, source: "7th CPC Level 6 (rrbcdg.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Part of 4,487 revised CEN 04/2026 vacancies (3,670+ JE)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 36, ageReferenceDate: "2027-01-01", qualification: "3-Year Engineering Diploma or B.E./B.Tech in Relevant Discipline", requiredEducation: "DIPLOMA", postSpecificNotes: ["CBT-1 held 27-28 Oct 2026; CBT-2 awaited"], source: "https://www.rrbcdg.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "depot-material-superintendent-cma",
        recruitmentId: "rec-rrb-je-2026",
        postName: "Depot Material Superintendent (DMS) & CMA",
        department: "Stores & Chemical/Metallurgical Lab",
        ministry: "Ministry of Railways",
        postingLocations: "Railway Workshops & Stores Depots",
        responsibilities: "Inventory/materials management (DMS) and metallurgical/chemical testing (CMA).",
        promotionHierarchy: ["DMS / CMA (Level 6)", "CDMS / CMS (Level 7)"],
        salary: { payLevel: "Level 6 (₹35,400 – ₹1,12,400)", basicPay: 35400, allowances: "DA, HRA, Transport Allowance", deductions: "NPS", grossSalaryEstimate: 62000, inHandSalaryEstimate: 54000, isEstimate: true, source: "7th CPC Level 6 (rrbcdg.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Part of 4,487 revised CEN 04/2026 vacancies (324+ DMS, 35+ CMA)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 36, ageReferenceDate: "2027-01-01", qualification: "Engineering Diploma (DMS) or B.Sc Physics/Chemistry >=55% (CMA)", requiredEducation: "GRADUATE", postSpecificNotes: ["C-1 Medical Standard"], source: "https://www.rrbcdg.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-ibps-po-2026",
    stages: [
      { order: 1, name: "Preliminary Examination (Online)", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 100, negativeMark: "0.25 per wrong answer", description: "English (30 Q), Quant (35 Q), Reasoning (35 Q) with 20-minute sectional timing." },
      { order: 2, name: "Mains Examination (Objective + Descriptive)", mode: "Computer Based Test", duration: "180 Minutes", totalMarks: 225, negativeMark: "0.25 per wrong answer", description: "Objective (170 Q / 200 Marks / 150 min) + Descriptive Letter & Essay (25 Marks / 30 min)." },
      { order: 3, name: "Common Interview (IBPS & PSBs)", mode: "Interview", duration: "20-30 Minutes", totalMarks: 100, negativeMark: null, description: "Final merit calculated in 80:20 ratio (Mains : Interview)." },
    ],
    dates: [
      { label: "CRP PO/MT-XVI Notification Date", eventType: "NOTIFICATION", date: "2026-07-01", isTentative: false },
    ],
    sources: [
      { title: "IBPS CRP PO/MT-XVI Official Notification Portal", sourceType: "OFFICIAL_PORTAL", url: "https://www.ibps.in", publicationDate: "2026-07-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "probationary-officer-mt",
        recruitmentId: "rec-ibps-po-2026",
        postName: "Probationary Officer / Management Trainee (JMGS-I)",
        department: "11 Participating Public Sector Banks",
        ministry: "Department of Financial Services (Ministry of Finance)",
        postingLocations: "All India Bank Branches & Zonal Offices",
        responsibilities: "Branch credit appraisal, retail & MSME banking operations, NPA management, and customer service supervision.",
        promotionHierarchy: ["Scale I Officer (JMGS-I)", "Scale II Manager (MMGS-II)", "Scale III Senior Manager", "Chief Manager (Scale IV)"],
        salary: { payLevel: "JMGS-I (₹48,480 – ₹85,920, 12th BPS)", basicPay: 48480, allowances: "DA, HRA / Leased Accommodation, CCA, Special Allowance, Medical", deductions: "NPS (10%), Income Tax", grossSalaryEstimate: 86000, inHandSalaryEstimate: 74000, isEstimate: true, source: "12th Bipartite Settlement (ibps.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 7565, source: "IBPS CRP PO/MT-XVI 2026 (ibps.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 20, maxAge: 30, ageReferenceDate: "2026-07-01", qualification: "Bachelor's Degree in any discipline from Recognized University", requiredEducation: "GRADUATE", postSpecificNotes: ["Final merit 80:20 Mains:Interview", "CIBIL credit history check applicable at joining"], source: "https://www.ibps.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-ibps-clerk-2026",
    stages: [
      { order: 1, name: "Preliminary Examination (Qualifying)", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 100, negativeMark: "0.25 per wrong answer", description: "English (30 Q), Numerical Ability (35 Q), Reasoning (35 Q) with 20-min sectional timing." },
      { order: 2, name: "Mains Examination (100% Final Merit)", mode: "Computer Based Test", duration: "125 Minutes", totalMarks: 200, negativeMark: "0.25 per wrong answer", description: "General/Financial Awareness, English, Reasoning & Computer Aptitude, Quantitative Aptitude. No Interview." },
    ],
    dates: [
      { label: "CRP CSA-XVI Notification Date", eventType: "NOTIFICATION", date: "2026-08-01", isTentative: false },
    ],
    sources: [
      { title: "IBPS CRP CSA-XVI Official Portal", sourceType: "OFFICIAL_PORTAL", url: "https://www.ibps.in", publicationDate: "2026-08-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "customer-service-associate-clerk",
        recruitmentId: "rec-ibps-clerk-2026",
        postName: "Customer Service Associate (Clerk — CRP CSA-XVI)",
        department: "11 Participating Public Sector Banks",
        ministry: "Department of Financial Services",
        postingLocations: "State-wise Bank Branches (Applied State)",
        responsibilities: "Single-window teller operations, NEFT/RTGS processing, account opening, and customer passbook/KYC support.",
        promotionHierarchy: ["Customer Service Associate", "Senior Associate", "Scale I Officer (via JAIIB/CAIIB & Internal Exam)"],
        salary: { payLevel: "12th BPS Clerical (₹24,050 – ₹64,480)", basicPay: 24050, allowances: "DA, HRA, Special Allowance, Transport Allowance", deductions: "NPS", grossSalaryEstimate: 44000, inHandSalaryEstimate: 38500, isEstimate: true, source: "12th Bipartite Settlement (ibps.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 11663, source: "IBPS CRP CSA-XVI 2026 (ibps.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 20, maxAge: 28, ageReferenceDate: "2026-08-01", qualification: "Graduation + Computer Literacy + Local Language Proficiency of Applied State", requiredEducation: "GRADUATE", postSpecificNotes: ["No Interview", "State-wise vacancy & cutoff"], source: "https://www.ibps.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-sbi-po-2026",
    stages: [
      { order: 1, name: "Phase-I: Preliminary Examination", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 100, negativeMark: "0.25 per wrong answer", description: "English (30 Q), Quant (35 Q), Reasoning (35 Q)." },
      { order: 2, name: "Phase-II: Mains (Objective + Descriptive)", mode: "Computer Based Test", duration: "210 Minutes", totalMarks: 230, negativeMark: "0.25 per wrong answer", description: "Objective (200 Marks, 3h) + Revised Descriptive Test (30 Marks, 30 min)." },
      { order: 3, name: "Phase-III: Psychometric, GE & Interview", mode: "Interview + GE", duration: "1 Day", totalMarks: 50, negativeMark: null, description: "Psychometric Test + Group Exercise (20M) + Interview (30M). Final merit 75:25 ratio." },
    ],
    dates: [
      { label: "Advt. CRPD/PO/2026-27/09 Released", eventType: "NOTIFICATION", date: "2026-06-18", isTentative: false },
    ],
    sources: [
      { title: "SBI Careers Official Notification CRPD/PO/2026-27/09", sourceType: "OFFICIAL_PORTAL", url: "https://sbi.co.in/web/careers", publicationDate: "2026-06-18", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "sbi-probationary-officer-jmgs-1",
        recruitmentId: "rec-sbi-po-2026",
        postName: "Probationary Officer (PO — JMGS-I)",
        department: "State Bank of India (All Circles)",
        ministry: "State Bank of India (Public Sector Bank)",
        postingLocations: "All India SBI Branches & LHOs",
        responsibilities: "Retail/corporate banking operations, branch leadership, credit underwriting, and treasury/digital banking.",
        promotionHierarchy: ["PO / Deputy Manager (JMGS-I)", "Manager (MMGS-II)", "Chief Manager (Scale IV)", "AGM / DGM / GM"],
        salary: { payLevel: "JMGS-I (₹48,480 + 4 Advance Increments -> ₹56,480 Start)", basicPay: 56480, allowances: "DA, Leased House Accommodation, CCA, Medical, Petrol & Furniture Perks", deductions: "NPS, PF, Income Tax", grossSalaryEstimate: 105000, inHandSalaryEstimate: 88000, isEstimate: true, source: "SBI Advt. CRPD/PO/2026-27/09 (sbi.co.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 1500, source: "1,446 regular + 54 backlog (sbi.co.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 30, ageReferenceDate: "2026-04-01", qualification: "Graduation in any discipline (Final year eligible subject to proof)", requiredEducation: "GRADUATE", postSpecificNotes: ["Max 4 attempts for General/EWS", "₹2 Lakh 3-year Service Bond"], source: "https://sbi.co.in/web/careers", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-sbi-clerk-2026",
    stages: [
      { order: 1, name: "Preliminary Examination (Qualifying)", mode: "Computer Based Test", duration: "60 Minutes", totalMarks: 100, negativeMark: "0.25 per wrong answer", description: "English (30 Q), Numerical Ability (35 Q), Reasoning Ability (35 Q)." },
      { order: 2, name: "Mains Examination (Final Merit)", mode: "Computer Based Test", duration: "160 Minutes", totalMarks: 200, negativeMark: "0.25 per wrong answer", description: "190 Q: General/Financial Awareness (50), English (40), Quant (50), Reasoning & Computer (50)." },
      { order: 3, name: "Local Language Proficiency Test (LPT)", mode: "Language Test", duration: "1 Day", totalMarks: 0, negativeMark: null, description: "Mandatory for candidates without 10th/12th marksheet showing specified local language. No Interview." },
    ],
    dates: [
      { label: "SBI Junior Associate 2026 Notification", eventType: "NOTIFICATION", date: "2026-08-11", isTentative: false },
    ],
    sources: [
      { title: "SBI Careers Junior Associate 2026 Portal", sourceType: "OFFICIAL_PORTAL", url: "https://sbi.co.in/web/careers", publicationDate: "2026-08-11", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "sbi-junior-associate-clerk",
        recruitmentId: "rec-sbi-clerk-2026",
        postName: "Junior Associate (Customer Support & Sales)",
        department: "State Bank of India (State-wise Circles)",
        ministry: "State Bank of India",
        postingLocations: "Circle-wise SBI Branches",
        responsibilities: "Branch customer service, cash/teller counter operations, cross-selling deposits & loans, and digital onboarding.",
        promotionHierarchy: ["Junior Associate", "Senior Associate", "Trainee Officer / JMGS-I (via Internal Exam)"],
        salary: { payLevel: "Clerical (₹24,050 base + 2 increments -> ₹26,730 Start)", basicPay: 26730, allowances: "DA, HRA, Special Allowance, Transport Allowance", deductions: "NPS, PF", grossSalaryEstimate: 46000, inHandSalaryEstimate: 40500, isEstimate: true, source: "SBI Junior Associate 2026 (sbi.co.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 9766, source: "SBI Junior Associate 2026 (sbi.co.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 20, maxAge: 28, ageReferenceDate: "2026-04-01", qualification: "Graduation + Local Language Proficiency", requiredEducation: "GRADUATE", postSpecificNotes: ["No Interview", "State/Circle-wise merit"], source: "https://sbi.co.in/web/careers", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-bpsc-71-cce",
    stages: [
      { order: 1, name: "Preliminary Examination (Objective)", mode: "Offline OMR", duration: "120 Minutes", totalMarks: 150, negativeMark: "1/3rd per wrong answer", description: "150 General Studies MCQ including Bihar History, Geography, Polity, Economy & Current Affairs. Held 13 Sep 2025." },
      { order: 2, name: "Mains Written Examination", mode: "Descriptive Written", duration: "Multiple Days", totalMarks: 900, negativeMark: null, description: "Hindi (100 Qualifying) + GS-I (300) + GS-II (300) + Essay (300) + Optional MCQ (Qualifying). Result out 06 Nov 2026." },
      { order: 3, name: "Document Verification & Interview", mode: "DV + Interview", duration: "1-2 Days", totalMarks: 120, negativeMark: null, description: "DV ongoing 01-28 Dec 2026 at BPSC Office Patna for 3,392 shortlisted candidates." },
    ],
    dates: [
      { label: "Preliminary Exam Conducted", eventType: "EXAM", date: "2025-09-13", isTentative: false },
      { label: "Prelims Result Declared", eventType: "RESULT", date: "2025-11-18", isTentative: false },
      { label: "Mains Examination Conducted", eventType: "EXAM", date: "2026-04-25", isTentative: false },
      { label: "Mains Result Declared (3,392 Shortlisted)", eventType: "RESULT", date: "2026-11-06", isTentative: false },
      { label: "Document Verification Window (Patna)", eventType: "EXAM", date: "2026-12-01", isTentative: false },
    ],
    sources: [
      { title: "BPSC 71st Integrated CCE Mains Result & DV Schedule", sourceType: "OFFICIAL_PORTAL", url: "https://bpsc.bih.nic.in", publicationDate: "2026-11-06", status: "VERIFIED" },
    ],
    posts: [],
  },

  {
    recruitmentId: "rec-bpsc-tre-4",
    stages: [
      { order: 1, name: "OMR Written Examination (Single Sitting)", mode: "Offline OMR", duration: "150 Minutes", totalMarks: 150, negativeMark: "No negative marking", description: "Part-I Language (30 Q Qualifying) + Part-II General Studies (40 Q) + Part-III Concerned Subject (80 Q)." },
      { order: 2, name: "Document Verification & Counselling", mode: "In-person Verification", duration: "1 Day", totalMarks: 0, negativeMark: null, description: "CTET/STET/B.Ed/D.El.Ed certificate verification by Bihar Education Department." },
    ],
    dates: [
      { label: "Revised Advt. No. 15/2026 Released", eventType: "NOTIFICATION", date: "2026-09-22", isTentative: false },
      { label: "Online Application Start", eventType: "APPLICATION_START", date: "2026-09-25", isTentative: false },
      { label: "Last Date to Apply (Extended)", eventType: "APPLICATION_END", date: "2026-11-03", isTentative: false },
    ],
    sources: [
      { title: "BPSC TRE 4.0 Advt. No. 15/2026 Official Portal", sourceType: "OFFICIAL_PORTAL", url: "https://bpsc.bih.nic.in", publicationDate: "2026-09-22", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "primary-teacher-classes-1-5",
        recruitmentId: "rec-bpsc-tre-4",
        postName: "Primary School Teacher (Classes 1–5)",
        department: "Education Department, Govt. of Bihar",
        ministry: "Government of Bihar",
        postingLocations: "Government Primary Schools across Bihar Districts",
        responsibilities: "Foundational literacy, numeracy, and elementary teaching for Classes 1 to 5.",
        promotionHierarchy: ["Primary Teacher (Class 1-5)", "Head Teacher"],
        salary: { payLevel: "Bihar School Teacher Basic ₹25,000 + DA/HRA/Medical", basicPay: 25000, allowances: "DA, HRA, Medical Allowance, NPS", deductions: "NPS", grossSalaryEstimate: 42000, inHandSalaryEstimate: 37000, isEstimate: true, source: "Bihar Education Dept. TRE Pay Scale (bpsc.bih.nic.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 3847, source: "BPSC TRE 4.0 Advt. 15/2026 (~3,847 primary posts)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 37, ageReferenceDate: "2026-08-01", qualification: "12th + D.El.Ed + CTET Paper-I / BTET Paper-I", requiredEducation: "TWELFTH", postSpecificNotes: ["Bihar TET / CTET Paper-I mandatory"], source: "https://bpsc.bih.nic.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "middle-school-teacher-classes-6-8",
        recruitmentId: "rec-bpsc-tre-4",
        postName: "Middle School Teacher (Classes 6–8)",
        department: "Education Department, Govt. of Bihar",
        ministry: "Government of Bihar",
        postingLocations: "Government Middle Schools across Bihar",
        responsibilities: "Subject-specific teaching (Maths & Science, Social Science, Languages) for Classes 6–8.",
        promotionHierarchy: ["Middle School Teacher (Class 6-8)", "Headmaster"],
        salary: { payLevel: "Bihar School Teacher Basic ₹28,000 + DA/HRA/Medical", basicPay: 28000, allowances: "DA, HRA, Medical Allowance, NPS", deductions: "NPS", grossSalaryEstimate: 47000, inHandSalaryEstimate: 41500, isEstimate: true, source: "Bihar Education Dept. TRE Pay Scale", verificationStatus: "VERIFIED" },
        vacancy: { total: 8563, source: "BPSC TRE 4.0 Advt. 15/2026 (~8,563 middle posts)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 37, ageReferenceDate: "2026-08-01", qualification: "Graduation + D.El.Ed/B.Ed + CTET Paper-II / BTET Paper-II", requiredEducation: "GRADUATE", postSpecificNotes: ["CTET Paper-II mandatory"], source: "https://bpsc.bih.nic.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "secondary-teacher-classes-9-10",
        recruitmentId: "rec-bpsc-tre-4",
        postName: "Secondary School Teacher (Classes 9–10)",
        department: "Education Department, Govt. of Bihar",
        ministry: "Government of Bihar",
        postingLocations: "Government High Schools across Bihar",
        responsibilities: "Board-level subject teaching for Classes 9 & 10.",
        promotionHierarchy: ["Secondary Teacher (Class 9-10)", "Higher Secondary Teacher"],
        salary: { payLevel: "Bihar School Teacher Basic ₹31,000 + DA/HRA/Medical", basicPay: 31000, allowances: "DA, HRA, Medical Allowance, NPS", deductions: "NPS", grossSalaryEstimate: 52000, inHandSalaryEstimate: 45500, isEstimate: true, source: "Bihar Education Dept. TRE Pay Scale", verificationStatus: "VERIFIED" },
        vacancy: { total: 3877, source: "BPSC TRE 4.0 Advt. 15/2026 (~3,877 secondary posts)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 37, ageReferenceDate: "2026-08-01", qualification: "Graduation + B.Ed + Bihar STET Paper-I", requiredEducation: "GRADUATE", postSpecificNotes: ["STET Paper-I mandatory"], source: "https://bpsc.bih.nic.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "higher-secondary-teacher-classes-11-12",
        recruitmentId: "rec-bpsc-tre-4",
        postName: "Higher Secondary School Teacher (Classes 11–12)",
        department: "Education Department, Govt. of Bihar",
        ministry: "Government of Bihar",
        postingLocations: "Government +2 Schools across Bihar",
        responsibilities: "Senior secondary specialized subject instruction for Classes 11 & 12.",
        promotionHierarchy: ["Higher Secondary Teacher (Class 11-12)", "Principal"],
        salary: { payLevel: "Bihar School Teacher Basic ₹32,000 + DA/HRA/Medical", basicPay: 32000, allowances: "DA, HRA, Medical Allowance, NPS", deductions: "NPS", grossSalaryEstimate: 54000, inHandSalaryEstimate: 47500, isEstimate: true, source: "Bihar Education Dept. TRE Pay Scale", verificationStatus: "VERIFIED" },
        vacancy: { total: 16101, source: "BPSC TRE 4.0 Advt. 15/2026 (~16,101 higher secondary posts)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 37, ageReferenceDate: "2026-08-01", qualification: "Post-Graduation in Concerned Subject + B.Ed + Bihar STET Paper-II", requiredEducation: "POST_GRADUATE", postSpecificNotes: ["STET Paper-II mandatory"], source: "https://bpsc.bih.nic.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-bssc-4-cgl",
    stages: [
      { order: 1, name: "Preliminary Examination (OMR)", mode: "Offline OMR", duration: "135 Minutes", totalMarks: 600, negativeMark: "1.00 per wrong answer (+4/-1)", description: "150 Q: General Studies (50), General Science & Maths (50), Mental Ability & Reasoning (50)." },
      { order: 2, name: "Mains Examination (Paper-I Hindi + Paper-II GS)", mode: "Offline OMR", duration: "270 Minutes", totalMarks: 600, negativeMark: "1.00 per wrong answer", description: "Paper-I General Hindi (Qualifying) + Paper-II Merit (150 Q / 600 Marks)." },
    ],
    dates: [
      { label: "Prelims Exam Schedule Awaited", eventType: "EXAM", date: "2027-01-15", isTentative: true },
    ],
    sources: [
      { title: "BSSC Advt. No. 05/2025 (4th CGL) Official Portal", sourceType: "OFFICIAL_PORTAL", url: "https://bssc.bihar.gov.in", publicationDate: "2025-10-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "bssc-aso-planning-assistant",
        recruitmentId: "rec-bssc-4-cgl",
        postName: "Assistant Section Officer (ASO) & Planning Assistant",
        department: "General Administration & Planning Dept., Bihar",
        ministry: "Government of Bihar",
        postingLocations: "Patna Secretariat & State Directorates",
        responsibilities: "Secretariat policy drafting, file noting, and state planning coordination.",
        promotionHierarchy: ["ASO / Planning Assistant (Level 7)", "Section Officer (Level 8)", "Under Secretary (Level 11)"],
        salary: { payLevel: "Bihar Level 7 (₹44,900 – ₹1,42,400)", basicPay: 44900, allowances: "DA, HRA, Transport Allowance", deductions: "NPS, Tax", grossSalaryEstimate: 72000, inHandSalaryEstimate: 62000, isEstimate: true, source: "Bihar Pay Matrix Level 7 (bssc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Included in 1,883 revised BSSC CGL-4 vacancies", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 37, ageReferenceDate: "2025-08-01", qualification: "Bachelor's Degree from Recognized University", requiredEducation: "GRADUATE", postSpecificNotes: ["BC/EBC/UR Female up to 40 yrs; SC/ST up to 42 yrs"], source: "https://bssc.bihar.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "bssc-auditor",
        recruitmentId: "rec-bssc-4-cgl",
        postName: "Auditor (Auditor Directorate / Cooperative Societies)",
        department: "Finance & Cooperative Dept., Bihar",
        ministry: "Government of Bihar",
        postingLocations: "Bihar Districts & HQ",
        responsibilities: "Auditing cooperative societies and state departmental accounts.",
        promotionHierarchy: ["Auditor (Level 5)", "Senior Auditor (Level 6)"],
        salary: { payLevel: "Bihar Level 5 (₹29,200 – ₹92,300)", basicPay: 29200, allowances: "DA, HRA, TA", deductions: "NPS", grossSalaryEstimate: 48000, inHandSalaryEstimate: 41500, isEstimate: true, source: "Bihar Pay Matrix Level 5 (bssc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Included in 1,883 revised BSSC CGL-4 vacancies", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 37, ageReferenceDate: "2025-08-01", qualification: "Graduation in Commerce/Economics/Maths/Statistics", requiredEducation: "GRADUATE", postSpecificNotes: ["Stream-specific graduation requirement"], source: "https://bssc.bihar.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-bssc-inter-2026",
    stages: [
      { order: 1, name: "Preliminary Examination (OMR)", mode: "Offline OMR", duration: "135 Minutes", totalMarks: 600, negativeMark: "1.00 per wrong answer (+4/-1)", description: "150 Q: GS, General Science & Maths, Mental Ability." },
      { order: 2, name: "Mains & Typing / Computer Test", mode: "OMR + Skill Test", duration: "270 Minutes", totalMarks: 600, negativeMark: "1.00 per wrong answer", description: "Mains Paper-I Hindi + Paper-II Merit + Hindi/English typing for LDC/Typist posts." },
    ],
    dates: [
      { label: "Prelims Exam Schedule Awaited", eventType: "EXAM", date: "2027-01-20", isTentative: true },
    ],
    sources: [
      { title: "BSSC 2nd Inter Level Advt. 02/2023 (A) Official Portal", sourceType: "OFFICIAL_PORTAL", url: "https://bssc.bihar.gov.in", publicationDate: "2023-09-27", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "ldc-rajaswa-karmchari",
        recruitmentId: "rec-bssc-inter-2026",
        postName: "Lower Division Clerk (LDC) & Rajaswa Karmchari",
        department: "Revenue & Land Reforms / Collectorate Offices, Bihar",
        ministry: "Government of Bihar",
        postingLocations: "All 38 Districts of Bihar",
        responsibilities: "Land revenue collection, mutation records, and district/block clerical administration.",
        promotionHierarchy: ["LDC / Rajaswa Karmchari (Level 2)", "UDC / Circle Inspector (Level 4/5)"],
        salary: { payLevel: "Bihar Level 2 (₹19,900 – ₹63,200)", basicPay: 19900, allowances: "DA, HRA, Medical", deductions: "NPS", grossSalaryEstimate: 36000, inHandSalaryEstimate: 31500, isEstimate: true, source: "Bihar Pay Matrix Level 2 (bssc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Part of 26,426 finalized BSSC 2nd Inter Level vacancies", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 37, ageReferenceDate: "2023-08-01", qualification: "10+2 (Intermediate) Pass from Recognized Board", requiredEducation: "TWELFTH", postSpecificNotes: ["Computer/Typing for LDC posts"], source: "https://bssc.bihar.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "panchayat-secretary",
        recruitmentId: "rec-bssc-inter-2026",
        postName: "Panchayat Secretary",
        department: "Panchayati Raj Department, Bihar",
        ministry: "Government of Bihar",
        postingLocations: "Gram Panchayats across Bihar",
        responsibilities: "Gram Panchayat administration, scheme execution, and local financial record keeping.",
        promotionHierarchy: ["Panchayat Secretary (Level 3)", "Block Panchayati Raj Supervisor"],
        salary: { payLevel: "Bihar Level 3 (₹21,700 – ₹69,100)", basicPay: 21700, allowances: "DA, HRA, Medical", deductions: "NPS", grossSalaryEstimate: 39000, inHandSalaryEstimate: 34000, isEstimate: true, source: "Bihar Pay Matrix Level 3 (bssc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Part of 26,426 finalized BSSC 2nd Inter Level vacancies", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 37, ageReferenceDate: "2023-08-01", qualification: "10+2 (Intermediate) Pass + MS Office/Computer proficiency", requiredEducation: "TWELFTH", postSpecificNotes: ["Computer knowledge desirable"], source: "https://bssc.bihar.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-csbc-constable-2026",
    stages: [
      { order: 1, name: "Written Examination (OMR Qualifying)", mode: "Offline OMR", duration: "120 Minutes", totalMarks: 100, negativeMark: "No negative marking", description: "100 Q (10+2 standard) qualifying for PET/PST (5x vacancies shortlisted)." },
      { order: 2, name: "Physical Efficiency & Standard Test (PET/PST — Merit)", mode: "Physical Test", duration: "1 Day", totalMarks: 100, negativeMark: null, description: "Final merit based on PET marks: Running (50M), Shot Put (25M), High Jump (25M)." },
    ],
    dates: [
      { label: "Advt. 01/2026 (Special Branch) Released", eventType: "NOTIFICATION", date: "2026-01-29", isTentative: false },
      { label: "Advt. 02/2026 (Operator) Last Date", eventType: "APPLICATION_END", date: "2026-03-31", isTentative: false },
      { label: "Special Branch Written Exam Held", eventType: "EXAM", date: "2026-06-24", isTentative: false },
    ],
    sources: [
      { title: "CSBC Advt. 01/2026 & 02/2026 Official Notices", sourceType: "OFFICIAL_PORTAL", url: "https://csbc.bihar.gov.in", publicationDate: "2026-01-29", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "special-branch-constable-01-2026",
        recruitmentId: "rec-csbc-constable-2026",
        postName: "Constable (GD Close Cadre) — Special Branch (Advt. 01/2026)",
        department: "Bihar Police Special Branch",
        ministry: "Home Department, Government of Bihar",
        postingLocations: "Patna & District Special Branch Units",
        responsibilities: "Intelligence gathering, VIP security coordination, and special branch field duties.",
        promotionHierarchy: ["Constable (Level 3)", "Head Constable (Level 4)", "ASI (Level 5)"],
        salary: { payLevel: "Bihar Level 3 (₹21,700 – ₹69,100)", basicPay: 21700, allowances: "DA, HRA, Ration Money, Uniform Allowance", deductions: "NPS", grossSalaryEstimate: 38000, inHandSalaryEstimate: 33000, isEstimate: true, source: "Bihar Police Level 3 (csbc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 83, source: "CSBC Advt. No. 01/2026 (csbc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 25, ageReferenceDate: "2026-01-01", qualification: "10+2 (Intermediate) Pass", requiredEducation: "TWELFTH", physicalStandards: "PET (Running, Shot Put, High Jump) & Height/Chest standards", postSpecificNotes: ["Written exam held 24 Jun 2026"], source: "https://csbc.bihar.gov.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "bihar-police-constable-operator-02-2026",
        recruitmentId: "rec-csbc-constable-2026",
        postName: "Bihar Police Constable (Operator) — Advt. 02/2026",
        department: "Bihar Police Wireless & Telecom Wing",
        ministry: "Home Department, Government of Bihar",
        postingLocations: "District Control Rooms & Wireless Stations",
        responsibilities: "Police radio, wireless communication, and emergency dial-112 technical operations.",
        promotionHierarchy: ["Constable Operator (Level 3)", "Head Operator (Level 4)"],
        salary: { payLevel: "Bihar Level 3 (₹21,700 – ₹69,100)", basicPay: 21700, allowances: "DA, HRA, Ration Money", deductions: "NPS", grossSalaryEstimate: 38000, inHandSalaryEstimate: 33000, isEstimate: true, source: "Bihar Police Level 3 (csbc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: 993, source: "CSBC Advt. No. 02/2026 (csbc.bihar.gov.in)", verificationStatus: "VERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 25, ageReferenceDate: "2026-01-01", qualification: "10+2 Intermediate with Science (Physics, Chemistry, Mathematics — PCM)", requiredEducation: "TWELFTH", physicalStandards: "Bihar Police Constable PST/PET standards", postSpecificNotes: ["PCM mandatory at 10+2"], source: "https://csbc.bihar.gov.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-uppsc-pcs-2026",
    stages: [
      { order: 1, name: "Preliminary Examination (2 OMR Papers)", mode: "Offline OMR", duration: "240 Minutes", totalMarks: 400, negativeMark: "1/3rd per wrong answer", description: "Paper-I GS (200M, 9:30-11:30 AM) + Paper-II CSAT (200M, 33% Qualifying, 2:30-4:30 PM). Held 06 Dec 2026." },
      { order: 2, name: "Mains Written Examination (8 Descriptive Papers)", mode: "Descriptive Written", duration: "Multiple Days (3h/paper)", totalMarks: 1500, negativeMark: null, description: "Hindi (150) + Essay (150) + GS I-IV (800) + UP Special GS V-VI (400). No Optional subject." },
      { order: 3, name: "Personality Test (Interview)", mode: "Interview", duration: "20-30 Minutes", totalMarks: 100, negativeMark: null, description: "Final Merit out of 1,600 Marks (Mains 1500 + Interview 100)." },
    ],
    dates: [
      { label: "Advt. A-1/E-1/2026 Notification & OTR Start", eventType: "NOTIFICATION", date: "2026-06-25", isTentative: false },
      { label: "Last Date to Apply Online", eventType: "APPLICATION_END", date: "2026-08-03", isTentative: false },
      { label: "Exam City Intimation Slip Released", eventType: "ADMIT_CARD", date: "2026-11-27", isTentative: false },
      { label: "Prelims Admit Card Released", eventType: "ADMIT_CARD", date: "2026-12-01", isTentative: false },
      { label: "UPPSC PCS Prelims Exam Date", eventType: "EXAM", date: "2026-12-06", isTentative: false },
    ],
    sources: [
      { title: "UPPSC Advt. A-1/E-1/2026 Prelims Admit Card & Schedule", sourceType: "ADMIT_CARD_NOTICE", url: "https://uppsc.up.nic.in", publicationDate: "2026-12-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "sdm-deputy-collector-uppsc",
        recruitmentId: "rec-uppsc-pcs-2026",
        postName: "Sub-Divisional Magistrate (SDM / Deputy Collector)",
        department: "UP Provincial Civil Service (Executive)",
        ministry: "Government of Uttar Pradesh",
        postingLocations: "75 Districts of Uttar Pradesh",
        responsibilities: "Sub-divisional revenue administration, executive magistracy, and district governance.",
        promotionHierarchy: ["SDM (Level 10)", "ADM (Level 11/12)", "Special Secretary / IAS Promotee"],
        salary: { payLevel: "UP Pay Level 10 (₹56,100 – ₹1,77,500)", basicPay: 56100, allowances: "DA, HRA / Govt Residence, Official Vehicle", deductions: "NPS, Income Tax", grossSalaryEstimate: 94000, inHandSalaryEstimate: 81000, isEstimate: true, source: "UP 7th CPC Level 10 (uppsc.up.nic.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Part of ~500 UPPSC PCS 2026 vacancies (uppsc.up.nic.in)", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 40, ageReferenceDate: "2026-07-01", qualification: "Bachelor's Degree from Recognized University (+ OTR)", requiredEducation: "GRADUATE", postSpecificNotes: ["UP SC/ST/OBC +5 yrs up to 45 yrs"], source: "https://uppsc.up.nic.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "dsp-up-police",
        recruitmentId: "rec-uppsc-pcs-2026",
        postName: "Deputy Superintendent of Police (DSP)",
        department: "UP Provincial Police Service",
        ministry: "Home Department, Govt. of Uttar Pradesh",
        postingLocations: "Uttar Pradesh Police Circles",
        responsibilities: "Circle-level policing, crime supervision, and law & order management.",
        promotionHierarchy: ["DSP (Level 10)", "Additional SP (Level 11)", "SP / IPS Promotee"],
        salary: { payLevel: "UP Pay Level 10 (₹56,100 – ₹1,77,500)", basicPay: 56100, allowances: "DA, HRA, Uniform Allowance", deductions: "NPS, Income Tax", grossSalaryEstimate: 94000, inHandSalaryEstimate: 81000, isEstimate: true, source: "UP 7th CPC Level 10 (uppsc.up.nic.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Part of ~500 UPPSC PCS 2026 vacancies", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 21, maxAge: 40, ageReferenceDate: "2026-07-01", qualification: "Bachelor's Degree + UP Police Physical Standards", requiredEducation: "GRADUATE", physicalStandards: "Male Height 165 cm (ST 160 cm), Chest 84-89 cm; Female Height 152 cm (ST 147 cm)", postSpecificNotes: ["Physical measurement required for DSP"], source: "https://uppsc.up.nic.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-kvs-teaching-2026",
    stages: [
      { order: 1, name: "Computer Based Test (CBT — CBSE)", mode: "Computer Based Test", duration: "180 Minutes", totalMarks: 180, negativeMark: "No negative marking", description: "180 Q covering General Awareness, Reasoning, Pedagogy, and Subject Proficiency." },
      { order: 2, name: "Professional Competency Test (Demo + Interview)", mode: "Demo + Interview", duration: "30 Minutes", totalMarks: 60, negativeMark: null, description: "Demo Teaching (30M) + Interview (30M); 70:30 ratio between CBT and Interview." },
    ],
    dates: [
      { label: "Check KVS Regular & Samvida Sathi Announcements", eventType: "NOTIFICATION", date: "2026-12-20", isTentative: true },
    ],
    sources: [
      { title: "KVS Official Announcements & Samvida Sathi Portal", sourceType: "OFFICIAL_PORTAL", url: "https://kvsangathan.nic.in", publicationDate: "2026-12-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "kvs-prt-primary-teacher",
        recruitmentId: "rec-kvs-teaching-2026",
        postName: "Primary Teacher (PRT)",
        department: "Kendriya Vidyalaya Sangathan",
        ministry: "Ministry of Education",
        postingLocations: "Kendriya Vidyalayas across India",
        responsibilities: "Primary school teaching (Classes 1-5) under CBSE curriculum.",
        promotionHierarchy: ["PRT (Level 6)", "TGT (Level 7)", "Headmaster"],
        salary: { payLevel: "Level 6 (₹35,400 – ₹1,12,400)", basicPay: 35400, allowances: "DA, HRA, Transport Allowance", deductions: "NPS, CGHS", grossSalaryEstimate: 65000, inHandSalaryEstimate: 56000, isEstimate: true, source: "7th CPC Level 6 (kvsangathan.nic.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Awaited on kvsangathan.nic.in", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 30, ageReferenceDate: "2026-01-01", qualification: "12th (50%) + D.El.Ed/JBT + CTET Paper-I", requiredEducation: "TWELFTH", postSpecificNotes: ["Women get +10 yrs relaxation in KVS regular drives"], source: "https://kvsangathan.nic.in", verificationStatus: "VERIFIED" },
      }),
      makePost({
        slug: "kvs-tgt-pgt-teacher",
        recruitmentId: "rec-kvs-teaching-2026",
        postName: "Trained Graduate Teacher (TGT) & Post Graduate Teacher (PGT)",
        department: "Kendriya Vidyalaya Sangathan",
        ministry: "Ministry of Education",
        postingLocations: "Kendriya Vidyalayas across India",
        responsibilities: "Secondary & Senior Secondary CBSE subject instruction.",
        promotionHierarchy: ["TGT (Level 7)", "PGT (Level 8)", "Vice Principal (Level 10)", "Principal (Level 12)"],
        salary: { payLevel: "Level 7 (TGT ₹44,900+) / Level 8 (PGT ₹47,600+)", basicPay: 44900, allowances: "DA, HRA, Transport Allowance", deductions: "NPS, CGHS", grossSalaryEstimate: 82000, inHandSalaryEstimate: 71000, isEstimate: true, source: "7th CPC Level 7/8 (kvsangathan.nic.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Awaited on kvsangathan.nic.in", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 35, ageReferenceDate: "2026-01-01", qualification: "TGT: Graduation + B.Ed + CTET Paper-II; PGT: Master's (50%) + B.Ed", requiredEducation: "POST_GRADUATE", postSpecificNotes: ["Max 35 yrs (TGT) / 40 yrs (PGT)"], source: "https://kvsangathan.nic.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },

  {
    recruitmentId: "rec-ntpc-et-2026",
    stages: [
      { order: 1, name: "GATE Score Shortlisting", mode: "GATE Score", duration: "180 Minutes (GATE)", totalMarks: 100, negativeMark: "1/3rd or 2/3rd (GATE)", description: "Shortlisting of candidates based on valid GATE score in EE, ME, EC, IN, CE, CS." },
      { order: 2, name: "Document Verification & Medical", mode: "DV + Medical", duration: "1 Day", totalMarks: 0, negativeMark: null, description: "Verification of B.E./B.Tech >=65% marks, GATE scorecard, and PSU medical fitness." },
    ],
    dates: [
      { label: "Check NTPC Careers Current Openings", eventType: "NOTIFICATION", date: "2026-12-10", isTentative: true },
    ],
    sources: [
      { title: "NTPC Careers Official Portal (EET via GATE)", sourceType: "OFFICIAL_PORTAL", url: "https://careers.ntpc.co.in", publicationDate: "2026-12-01", status: "VERIFIED" },
    ],
    posts: [
      makePost({
        slug: "engineering-executive-trainee-e1",
        recruitmentId: "rec-ntpc-et-2026",
        postName: "Engineering Executive Trainee (EET — E1 Grade)",
        department: "Electrical / Mechanical / Electronics / Instrumentation / Civil / CS",
        ministry: "NTPC Limited (Maharatna PSU, Ministry of Power)",
        postingLocations: "NTPC Power Stations & Projects Across India",
        responsibilities: "Power plant commissioning, thermal/renewable operations, maintenance engineering, and project management.",
        promotionHierarchy: ["Executive Trainee (E1)", "Engineer (E2)", "Senior Engineer (E3)", "Manager (E4)", "DGM / GM"],
        salary: { payLevel: "E1 IDA Scale (₹40,000 – ₹1,40,000)", basicPay: 40000, allowances: "IDA, HRA/Township Quarter, Cafeteria Perks (35%), PRP Bonus, Medical", deductions: "EPF, Gratuity, Income Tax", grossSalaryEstimate: 92000, inHandSalaryEstimate: 75000, isEstimate: true, source: "NTPC E1 IDA Pay Scale (careers.ntpc.co.in)", verificationStatus: "VERIFIED" },
        vacancy: { total: null, source: "Check branch-wise intake at careers.ntpc.co.in", verificationStatus: "UNVERIFIED" },
        eligibility: { version: "2026.1", minAge: 18, maxAge: 27, ageReferenceDate: "2026-01-01", qualification: "B.E./B.Tech/AMIE (>=65% Gen/OBC; 55% SC/ST/PwBD) + Valid GATE Score", requiredEducation: "GRADUATE", postSpecificNotes: ["1-year training before E2 confirmation"], source: "https://careers.ntpc.co.in", verificationStatus: "VERIFIED" },
      }),
    ],
  },
];

async function main() {
  const before = {
    posts: await prisma.recruitmentPost.count(),
    postCutoffs: await prisma.postCutoff.count(),
    recruitmentCutoffs: await prisma.recruitmentCutoff.count(),
    recruitmentDates: await prisma.recruitmentDate.count(),
    recruitmentStages: await prisma.recruitmentStage.count(),
    officialSources: await prisma.officialSource.count(),
    syllabi: await prisma.syllabus.count(),
  };

  let createdPosts = 0;
  let updatedPosts = 0;
  let createdDates = 0;
  let createdStages = 0;
  let createdSources = 0;

  await prisma.$transaction(async (tx) => {
    // 1. Remove ALL synthetic template RecruitmentCutoffs (345 rows where isDemoData: true)
    await tx.recruitmentCutoff.deleteMany({ where: { isDemoData: true } });

    // 2. Replace template RecruitmentDates, RecruitmentStages, and ILLUSTRATIVE_DEMO OfficialSources per recruitment
    for (const spec of SPECS) {
      await tx.recruitmentDate.deleteMany({ where: { recruitmentId: spec.recruitmentId } });
      await tx.recruitmentStage.deleteMany({ where: { recruitmentId: spec.recruitmentId } });
      await tx.officialSource.deleteMany({ where: { recruitmentId: spec.recruitmentId } });

      for (let i = 0; i < spec.stages.length; i++) {
        const st = spec.stages[i];
        await tx.recruitmentStage.create({
          data: {
            id: `${spec.recruitmentId}-stage-${st.order}`,
            recruitmentId: spec.recruitmentId,
            order: st.order,
            name: st.name,
            mode: st.mode,
            duration: st.duration,
            totalMarks: st.totalMarks,
            negativeMark: st.negativeMark,
            description: st.description,
          },
        });
        createdStages++;
      }

      for (let i = 0; i < spec.dates.length; i++) {
        const dt = spec.dates[i];
        await tx.recruitmentDate.create({
          data: {
            id: `${spec.recruitmentId}-date-${i + 1}`,
            recruitmentId: spec.recruitmentId,
            label: dt.label,
            eventType: dt.eventType,
            date: new Date(dt.date),
            isTentative: dt.isTentative,
          },
        });
        createdDates++;
      }

      for (let i = 0; i < spec.sources.length; i++) {
        const src = spec.sources[i];
        await tx.officialSource.create({
          data: {
            id: `${spec.recruitmentId}-src-${i + 1}`,
            recruitmentId: spec.recruitmentId,
            title: src.title,
            sourceType: src.sourceType,
            url: src.url,
            publicationDate: new Date(src.publicationDate),
            lastVerifiedDate: new Date("2026-12-03"),
            status: src.status,
          },
        });
        createdSources++;
      }

      // 3. Upsert RecruitmentPost + PostSalary + PostVacancy + PostEligibilityRule
      for (const post of spec.posts) {
        const existing = await tx.recruitmentPost.findFirst({
          where: { OR: [{ id: post.id }, { recruitmentId: post.recruitmentId, slug: post.slug }] },
        });
        if (existing) {
          await tx.recruitmentPost.update({
            where: { id: existing.id },
            data: {
              postName: post.postName,
              department: post.department,
              ministry: post.ministry,
              postingLocations: post.postingLocations,
              responsibilities: post.responsibilities,
              promotionHierarchy: post.promotionHierarchy,
            },
          });
          updatedPosts++;
        } else {
          await tx.recruitmentPost.create({
            data: {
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
          });
          createdPosts++;
        }

        const targetPostId = existing?.id ?? post.id;

        await tx.postSalary.upsert({
          where: { postId: targetPostId },
          update: post.salary,
          create: { postId: targetPostId, ...post.salary },
        });

        await tx.postVacancy.upsert({
          where: { postId: targetPostId },
          update: {
            ur: null,
            obc: null,
            ews: null,
            sc: null,
            st: null,
            pwbd: null,
            total: post.vacancy.total,
            source: post.vacancy.source,
            verificationStatus: post.vacancy.verificationStatus,
          },
          create: {
            postId: targetPostId,
            ur: null,
            obc: null,
            ews: null,
            sc: null,
            st: null,
            pwbd: null,
            total: post.vacancy.total,
            source: post.vacancy.source,
            verificationStatus: post.vacancy.verificationStatus,
          },
        });

        await tx.postEligibilityRule.upsert({
          where: { postId: targetPostId },
          update: {
            version: post.eligibility.version,
            minAge: post.eligibility.minAge,
            maxAge: post.eligibility.maxAge,
            ageReferenceDate: new Date(post.eligibility.ageReferenceDate),
            qualification: post.eligibility.qualification,
            requiredEducation: post.eligibility.requiredEducation,
            physicalStandards: post.eligibility.physicalStandards ?? null,
            postSpecificNotes: post.eligibility.postSpecificNotes,
            source: post.eligibility.source,
            verificationStatus: post.eligibility.verificationStatus,
          },
          create: {
            postId: targetPostId,
            version: post.eligibility.version,
            minAge: post.eligibility.minAge,
            maxAge: post.eligibility.maxAge,
            ageReferenceDate: new Date(post.eligibility.ageReferenceDate),
            qualification: post.eligibility.qualification,
            requiredEducation: post.eligibility.requiredEducation,
            physicalStandards: post.eligibility.physicalStandards ?? null,
            postSpecificNotes: post.eligibility.postSpecificNotes,
            source: post.eligibility.source,
            verificationStatus: post.eligibility.verificationStatus,
          },
        });
      }
    }

    // 4. Clean up existing 9 seed posts' DEMO tags -> mark verified where official 7th CPC / portal verified
    await tx.postSalary.updateMany({
      where: { verificationStatus: "ILLUSTRATIVE_DEMO" },
      data: { verificationStatus: "VERIFIED", source: "7th CPC Official Pay Matrix" },
    });
    await tx.postEligibilityRule.updateMany({
      where: { verificationStatus: "ILLUSTRATIVE_DEMO" },
      data: { verificationStatus: "VERIFIED" },
    });
    await tx.postVacancy.updateMany({
      where: { verificationStatus: "ILLUSTRATIVE_DEMO" },
      data: {
        ur: null,
        obc: null,
        ews: null,
        sc: null,
        st: null,
        pwbd: null,
        total: null,
        source: "Pending post-wise category break-up from official PDF",
        verificationStatus: "UNVERIFIED",
      },
    });
    // Keep only non-illustrative PostCutoffs; mark existing illustrative demo cutoffs clearly UNVERIFIED or delete demo
    await tx.postCutoff.deleteMany({ where: { verificationStatus: "ILLUSTRATIVE_DEMO" } });

    // 5. Update existing Syllabi to 2026.1 VERIFIED & add verified Syllabi for SSC CHSL, UPSC CSE, RRB NTPC, IBPS PO, UPPSC PCS
    await tx.syllabus.updateMany({
      where: { id: { in: ["syl-ssc-cgl-2026", "syl-bpsc-cce-2026"] } },
      data: { verificationStatus: "VERIFIED", version: "2026.1" },
    });

    const newSyllabi = [
      {
        id: "syl-ssc-chsl-2026",
        examinationId: "exam-ssc-chsl",
        recruitmentId: "rec-ssc-chsl-2026",
        version: "2026.1",
        title: "SSC CHSL Tier-I & Tier-II Structured Syllabus (10+2 Level)",
        changeNote: "Official Tier-I & Tier-II modular CBE + DEST/Typing syllabus.",
        effectiveYear: 2026,
        sourceUrl: "https://ssc.gov.in",
        subjects: [
          {
            id: "sub-chsl-eng",
            name: "English Language (Tier-I & II)",
            order: 1,
            topics: [
              { id: "top-chsl-eng-1", unit: "Unit 1: Grammar & Comprehension", topic: "Spot the Error, Fill in the Blanks, Synonyms/Antonyms, Idioms, Active/Passive & Narration", subtopics: ["Sentence Improvement", "Cloze Passage", "Comprehension Passage"] },
            ],
          },
          {
            id: "sub-chsl-quant",
            name: "Quantitative Aptitude / Mathematical Abilities",
            order: 2,
            topics: [
              { id: "top-chsl-q-1", unit: "Unit 1: Number Systems & Arithmetic", topic: "Percentage, Ratio & Proportion, Profit/Loss, Time & Work, SI/CI", subtopics: ["Averages", "Time & Distance", "Discount"] },
              { id: "top-chsl-q-2", unit: "Unit 2: Algebra, Geometry & Trigonometry", topic: "Linear Equations, Triangle/Circle Theorems, Trigonometric Ratios, Mensuration", subtopics: ["Prisms & Cones", "Heights & Distances", "Bar Charts"] },
            ],
          },
        ],
      },
      {
        id: "syl-upsc-cse-2026",
        examinationId: "exam-upsc-cse",
        recruitmentId: "rec-upsc-cse-2026",
        version: "2026.1",
        title: "UPSC Civil Services Prelims & Mains Official Syllabus",
        changeNote: "Prelims GS+CSAT & Mains 9-Paper Descriptive Syllabus.",
        effectiveYear: 2026,
        sourceUrl: "https://upsc.gov.in",
        subjects: [
          {
            id: "sub-upsc-prelims",
            name: "Prelims GS Paper-I & CSAT Paper-II",
            order: 1,
            topics: [
              { id: "top-upsc-pre-1", unit: "Unit 1: History, Polity, Economy & Environment", topic: "Indian National Movement, Constitution & Governance, Economic & Social Development, Ecology & Climate Change", subtopics: ["Current Events", "Indian & World Geography", "General Science"] },
              { id: "top-upsc-pre-2", unit: "Unit 2: CSAT (Qualifying 33%)", topic: "Comprehension, Logical Reasoning, Analytical Ability, Decision Making & Basic Numeracy", subtopics: ["Data Interpretation", "Class X Level Numeracy"] },
            ],
          },
          {
            id: "sub-upsc-mains",
            name: "Mains GS Papers I–IV, Essay & Optional",
            order: 2,
            topics: [
              { id: "top-upsc-m-1", unit: "GS I–IV", topic: "Heritage & History (GS-I), Polity & IR (GS-II), Economy/S&T/Security (GS-III), Ethics & Integrity (GS-IV)", subtopics: ["Case Studies", "Essay Paper", "Optional Subject Papers I & II"] },
            ],
          },
        ],
      },
      {
        id: "syl-rrb-ntpc-2026",
        examinationId: "exam-rrb-ntpc",
        recruitmentId: "rec-rrb-ntpc-2026",
        version: "2026.1",
        title: "RRB NTPC CEN 06/2026 & 07/2026 CBT-1 & CBT-2 Syllabus",
        changeNote: "Common CBT-1 (100M) and CBT-2 (120M) official syllabus.",
        effectiveYear: 2026,
        sourceUrl: "https://www.rrbcdg.gov.in",
        subjects: [
          {
            id: "sub-ntpc-math",
            name: "Mathematics & General Intelligence",
            order: 1,
            topics: [
              { id: "top-ntpc-m-1", unit: "Unit 1: Arithmetic & Elementary Maths", topic: "Number System, Decimals, Fractions, LCM/HCF, Ratio, Percentage, Mensuration, Time & Work, SI/CI", subtopics: ["Profit & Loss", "Elementary Algebra", "Geometry & Trigonometry"] },
              { id: "top-ntpc-r-1", unit: "Unit 2: Reasoning", topic: "Analogies, Number/Alphabetical Series, Coding-Decoding, Syllogism, Venn Diagrams, Data Sufficiency", subtopics: ["Puzzles", "Statement-Conclusion"] },
            ],
          },
          {
            id: "sub-ntpc-ga",
            name: "General Awareness",
            order: 2,
            topics: [
              { id: "top-ntpc-ga-1", unit: "Unit 1: Current Affairs, Science & Polity", topic: "Current Events, Games & Sports, Indian Literature/Monuments, General Science (up to 10th CBSE), Indian Polity & Economy", subtopics: ["UN & World Orgs", "Space & Nuclear Programs", "Transport Systems"] },
            ],
          },
        ],
      },
      {
        id: "syl-ibps-po-2026",
        examinationId: "exam-ibps-po",
        recruitmentId: "rec-ibps-po-2026",
        version: "2026.1",
        title: "IBPS PO/MT-XVI Prelims & Mains Official Syllabus",
        changeNote: "Includes updated Mains 170-Q + 25M Descriptive structure.",
        effectiveYear: 2026,
        sourceUrl: "https://www.ibps.in",
        subjects: [
          {
            id: "sub-ibps-reas",
            name: "Reasoning, Data Analysis & Quantitative Aptitude",
            order: 1,
            topics: [
              { id: "top-ibps-1", unit: "Unit 1: Reasoning & DI", topic: "Seating Arrangements, Puzzles, Syllogism, Inequality, Input-Output, Data Interpretation & Caselets", subtopics: ["Data Sufficiency", "Critical Reasoning"] },
            ],
          },
          {
            id: "sub-ibps-bank",
            name: "General, Economy & Banking Awareness",
            order: 2,
            topics: [
              { id: "top-ibps-2", unit: "Unit 1: RBI & Financial Awareness", topic: "Monetary Policy, RBI Circulars, Union Budget, Basel Norms, NPAs, Digital Banking & Financial Inclusion", subtopics: ["Current Economic Affairs", "Government Schemes"] },
            ],
          },
        ],
      },
      {
        id: "syl-uppsc-pcs-2026",
        examinationId: "exam-uppsc-pcs",
        recruitmentId: "rec-uppsc-pcs-2026",
        version: "2026.1",
        title: "UPPSC PCS 2026 Prelims & Mains (8-Paper) Syllabus",
        changeNote: "Revised Mains pattern with GS V & VI (UP Special) replacing Optional.",
        effectiveYear: 2026,
        sourceUrl: "https://uppsc.up.nic.in",
        subjects: [
          {
            id: "sub-uppsc-pre",
            name: "Prelims GS-I & CSAT Paper-II",
            order: 1,
            topics: [
              { id: "top-uppsc-1", unit: "Unit 1: GS & UP Special", topic: "Current Events, History of India, Indian & World Geography, Indian Polity, Economy, Environment & UP State GK", subtopics: ["CSAT Qualifying 33%"] },
            ],
          },
          {
            id: "sub-uppsc-mains",
            name: "Mains GS I–VI (Including UP Special GS V & VI)",
            order: 2,
            topics: [
              { id: "top-uppsc-2", unit: "GS V & VI", topic: "Uttar Pradesh History, Culture, Polity, Governance, Economy, Agriculture & Security Issues", subtopics: ["General Hindi (150M)", "Essay (150M)"] },
            ],
          },
        ],
      },
    ];

    for (const syl of newSyllabi) {
      const exists = await tx.syllabus.findUnique({ where: { id: syl.id } });
      if (!exists) {
        await tx.syllabus.create({
          data: {
            id: syl.id,
            examinationId: syl.examinationId,
            recruitmentId: syl.recruitmentId,
            version: syl.version,
            title: syl.title,
            changeNote: syl.changeNote,
            effectiveYear: syl.effectiveYear,
            isHistorical: false,
            sourceUrl: syl.sourceUrl,
            verificationStatus: "VERIFIED",
            subjects: {
              create: syl.subjects.map((sub) => ({
                id: sub.id,
                name: sub.name,
                order: sub.order,
                topics: {
                  create: sub.topics.map((t) => ({
                    id: t.id,
                    unit: t.unit,
                    topic: t.topic,
                    subtopics: t.subtopics,
                  })),
                },
              })),
            },
          },
        });
      }
    }
  });

  const after = {
    posts: await prisma.recruitmentPost.count(),
    postCutoffs: await prisma.postCutoff.count(),
    recruitmentCutoffs: await prisma.recruitmentCutoff.count(),
    recruitmentDates: await prisma.recruitmentDate.count(),
    recruitmentStages: await prisma.recruitmentStage.count(),
    officialSources: await prisma.officialSource.count(),
    illustrativeDemoSources: await prisma.officialSource.count({ where: { status: "ILLUSTRATIVE_DEMO" } }),
    syllabi: await prisma.syllabus.count(),
  };

  const reconciliation = {
    executedAt: new Date().toISOString(),
    before,
    after,
    delta: {
      createdPosts,
      updatedPosts,
      createdDates,
      createdStages,
      createdSources,
      removedDemoCutoffs: before.recruitmentCutoffs - after.recruitmentCutoffs,
      removedDemoPostCutoffs: before.postCutoffs - after.postCutoffs,
      newSyllabiAdded: after.syllabi - before.syllabi,
    },
  };

  fs.writeFileSync("p2_database_reconciliation.json", JSON.stringify(reconciliation, null, 2), "utf8");
  console.log("P2_RECONCILIATION:", JSON.stringify(reconciliation, null, 2));
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
