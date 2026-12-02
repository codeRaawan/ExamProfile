import { VerificationStatus } from "@/types/examprofile";

export interface SyllabusTopicItem {
  id: string;
  unit: string;
  topic: string;
  subtopics: string[];
}

export interface SyllabusSubjectItem {
  id: string;
  name: string;
  topics: SyllabusTopicItem[];
}

export interface SyllabusRecord {
  id: string;
  examinationId: string;
  version: string;
  title: string;
  changeNote: string;
  subjects: SyllabusSubjectItem[];
}

export interface PreviousYearPaperRecord {
  id: string;
  examinationId: string;
  year: number;
  stage: string;
  shift: string;
  language: "English / Hindi" | "English" | "Hindi";
  paperUrl: string;
  answerKeyUrl: string;
  topicTags: string[];
  difficulty: "Moderate" | "Moderate-Hard" | "Hard";
  verificationStatus: VerificationStatus;
}

export interface ExamPatternSection {
  subject: string;
  questions: number;
  marks: number;
}

export interface ExamPatternStage {
  stageName: string;
  duration: string;
  totalMarks: number;
  negativeMarking: string;
  sections: ExamPatternSection[];
  yearChangeNote: string;
}

export const EXAM_PATTERNS: Record<string, ExamPatternStage[]> = {
  "exam-ssc-cgl": [
    {
      stageName: "Tier-I (Qualifying CBT)",
      duration: "60 Minutes",
      totalMarks: 200,
      negativeMarking: "0.50 marks per wrong answer",
      yearChangeNote: "Qualifying in nature since 2022 pattern reform.",
      sections: [
        { subject: "General Intelligence & Reasoning", questions: 25, marks: 50 },
        { subject: "General Awareness", questions: 25, marks: 50 },
        { subject: "Quantitative Aptitude", questions: 25, marks: 50 },
        { subject: "English Comprehension", questions: 25, marks: 50 },
      ],
    },
    {
      stageName: "Tier-II Paper-I (Merit CBT)",
      duration: "150 Minutes",
      totalMarks: 390,
      negativeMarking: "1.00 mark per wrong answer",
      yearChangeNote: "Includes Computer Knowledge (60 marks) & DEST qualifying module.",
      sections: [
        { subject: "Mathematical Abilities", questions: 30, marks: 90 },
        { subject: "Reasoning & General Intelligence", questions: 30, marks: 90 },
        { subject: "English Language & Comprehension", questions: 45, marks: 135 },
        { subject: "General Awareness", questions: 25, marks: 75 },
      ],
    },
  ],
  "exam-bpsc-cce": [
    {
      stageName: "Preliminary Examination",
      duration: "120 Minutes",
      totalMarks: 150,
      negativeMarking: "1/3rd mark per wrong answer",
      yearChangeNote: "4-option format with 1/3rd negative marking.",
      sections: [{ subject: "General Studies (History, Bihar GK, Science, Polity, Current Affairs)", questions: 150, marks: 150 }],
    },
    {
      stageName: "Mains Written Examination",
      duration: "3 Hours per Paper",
      totalMarks: 900,
      negativeMarking: "Descriptive (No negative marking)",
      yearChangeNote: "Essay (300) + GS-I (300) + GS-II (300); Optional & Hindi are qualifying.",
      sections: [
        { subject: "Essay Paper", questions: 3, marks: 300 },
        { subject: "General Studies Paper I", questions: 8, marks: 300 },
        { subject: "General Studies Paper II", questions: 8, marks: 300 },
      ],
    },
  ],
};

export const SYLLABI: SyllabusRecord[] = [
  {
    id: "syl-ssc-cgl-2026",
    examinationId: "exam-ssc-cgl",
    version: "2026.1-DEMO",
    title: "SSC CGL Tier-I & Tier-II Structured Syllabus",
    changeNote: "Includes Statistics & Computer Knowledge Module-II.",
    subjects: [
      {
        id: "sub-quant",
        name: "Quantitative Aptitude",
        topics: [
          {
            id: "top-arith",
            unit: "Unit 1: Arithmetic",
            topic: "Percentages, Profit & Loss, Ratio & SI/CI",
            subtopics: ["Successive Percentage", "Installments", "Partnership", "Mixtures"],
          },
          {
            id: "top-adv",
            unit: "Unit 2: Advanced Maths",
            topic: "Geometry, Trigonometry, Algebra & Mensuration",
            subtopics: ["Circle Theorems", "Heights & Distances", "Prism & Pyramid", "Identities"],
          },
        ],
      },
      {
        id: "sub-english",
        name: "English Language & Comprehension",
        topics: [
          {
            id: "top-grammar",
            unit: "Unit 1: Grammar & Usage",
            topic: "Error Spotting, Voice, Narration & Cloze Test",
            subtopics: ["Active/Passive", "Direct/Indirect", "Para-jumbles", "Idioms"],
          },
        ],
      },
      {
        id: "sub-ga",
        name: "General Awareness & Computer",
        topics: [
          {
            id: "top-polity",
            unit: "Unit 1: GS Core",
            topic: "Indian Polity, Modern History, Economy & Science",
            subtopics: ["Fundamental Rights", "Budget & RBI", "1857-1947", "Biology Basics"],
          },
          {
            id: "top-comp",
            unit: "Unit 2: Computer Knowledge",
            topic: "OS, Networking, Memory & MS Office Shortcuts",
            subtopics: ["OSI Model", "RAM/ROM", "Cyber Security", "Excel Formulas"],
          },
        ],
      },
    ],
  },
  {
    id: "syl-bpsc-cce-2026",
    examinationId: "exam-bpsc-cce",
    version: "2026.1-DEMO",
    title: "BPSC Integrated CCE Prelims & Mains Syllabus",
    changeNote: "Includes dedicated Bihar Special History, Geography & Economy.",
    subjects: [
      {
        id: "sub-bpsc-gs",
        name: "General Studies & Bihar Special",
        topics: [
          {
            id: "top-bihar-hist",
            unit: "Unit 1: History of Bihar & India",
            topic: "1857 in Bihar, Champaran Satyagraha & Mauryan Art",
            subtopics: ["Kunwar Singh", "Pala & Mauryan Art", "Quit India in Bihar"],
          },
          {
            id: "top-bihar-econ",
            unit: "Unit 2: Economy & Geography",
            topic: "Bihar Economic Survey, River Systems & Agriculture",
            subtopics: ["Kosi & Gandak", "Fiscal Indicators", "Industrial Policy"],
          },
        ],
      },
    ],
  },
];

export const PREVIOUS_YEAR_PAPERS: PreviousYearPaperRecord[] = [
  {
    id: "pyq-ssc-2025-t1-s1",
    examinationId: "exam-ssc-cgl",
    year: 2025,
    stage: "Tier-I",
    shift: "14 Sep Shift-1",
    language: "English / Hindi",
    paperUrl: "https://ssc.gov.in",
    answerKeyUrl: "https://ssc.gov.in",
    topicTags: ["Arithmetic", "Geometry", "Polity", "Vocab"],
    difficulty: "Moderate",
    verificationStatus: "ILLUSTRATIVE_DEMO",
  },
  {
    id: "pyq-ssc-2024-t2",
    examinationId: "exam-ssc-cgl",
    year: 2024,
    stage: "Tier-II Paper-I",
    shift: "18 Jan Shift-1",
    language: "English / Hindi",
    paperUrl: "https://ssc.gov.in",
    answerKeyUrl: "https://ssc.gov.in",
    topicTags: ["Algebra", "Mensuration", "Computer Knowledge", "Comprehension"],
    difficulty: "Moderate-Hard",
    verificationStatus: "ILLUSTRATIVE_DEMO",
  },
  {
    id: "pyq-bpsc-2025-pre",
    examinationId: "exam-bpsc-cce",
    year: 2025,
    stage: "Prelims",
    shift: "Single Shift",
    language: "English / Hindi",
    paperUrl: "https://bpsc.bih.nic.in",
    answerKeyUrl: "https://bpsc.bih.nic.in",
    topicTags: ["Bihar Special", "Modern History", "Current Affairs", "General Science"],
    difficulty: "Moderate-Hard",
    verificationStatus: "ILLUSTRATIVE_DEMO",
  },
  {
    id: "pyq-upsc-2025-pre",
    examinationId: "exam-upsc-cse",
    year: 2025,
    stage: "Prelims GS-I",
    shift: "Morning",
    language: "English / Hindi",
    paperUrl: "https://upsc.gov.in",
    answerKeyUrl: "https://upsc.gov.in",
    topicTags: ["Polity", "Environment", "Economy", "International Relations"],
    difficulty: "Hard",
    verificationStatus: "ILLUSTRATIVE_DEMO",
  },
];
