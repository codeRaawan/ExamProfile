import {
  AppSettings,
  UserApplication,
  UserDocumentMetadata,
  UserNotification,
  UserProfile,
} from "@/types/examprofile";

export const DEFAULT_USER_PROFILE: UserProfile = {
  id: "user-demo-1",
  fullName: "Aarav Kumar",
  email: "aarav.aspirant@examprofile.in",
  dateOfBirth: "2000-05-14",
  category: "OBC",
  gender: "Male",
  domicileState: "Bihar",
  nationality: "Indian",
  highestQualification: "GRADUATE",
  qualificationCompletionDate: "2022-06-30",
  additionalQualifications: ["CCC Computer Certificate"],
  preferredExams: ["SSC", "BPSC", "RAILWAY", "BIHAR_STATE"],
  preferredStates: ["Bihar", "All India"],
  isPwbd: false,
};

export const DEFAULT_APPLICATIONS: UserApplication[] = [
  {
    id: "app-demo-1",
    recruitmentId: "rec-ssc-cgl-2026",
    status: "APPLIED",
    applicationNumber: "SSC26-9948102",
    registrationNumber: "REG-8821049",
    applicationDate: "2026-11-24",
    feePaid: 100,
    notes: "Tier-I mock scores averaging 154/200. Focus on Quant speed.",
    attachedDocIds: ["doc-1", "doc-2", "doc-5"],
    updatedAt: "2026-11-24T10:30:00Z",
  },
  {
    id: "app-demo-2",
    recruitmentId: "rec-bpsc-71-cce",
    status: "INTERESTED",
    applicationNumber: "",
    registrationNumber: "",
    applicationDate: "",
    feePaid: 0,
    notes: "Need to renew OBC NCL certificate before submitting.",
    attachedDocIds: ["doc-6"],
    updatedAt: "2026-11-28T15:00:00Z",
  },
  {
    id: "app-demo-3",
    recruitmentId: "rec-rrb-ntpc-2026",
    status: "EXAMINATION_SCHEDULED",
    applicationNumber: "RRB26-441092",
    registrationNumber: "CEN05-77120",
    applicationDate: "2026-11-12",
    feePaid: 500,
    notes: "Patna zone selected. CBT-1 expected Jan 2027.",
    attachedDocIds: ["doc-1", "doc-5"],
    updatedAt: "2026-11-29T09:15:00Z",
  },
];

export const DEFAULT_DOCUMENTS: UserDocumentMetadata[] = [
  {
    id: "doc-1",
    title: "Passport Photograph (White Background)",
    category: "Photograph",
    fileName: "passport_photo_2026.jpg",
    fileSizeKb: 48,
    uploadedAt: "2026-10-15",
  },
  {
    id: "doc-2",
    title: "Black Ink Signature Scan",
    category: "Signature",
    fileName: "signature_scan.png",
    fileSizeKb: 22,
    uploadedAt: "2026-10-15",
  },
  {
    id: "doc-3",
    title: "10th Matriculation Marksheet & Certificate",
    category: "10th Certificate",
    fileName: "cbse_10th_certificate.pdf",
    fileSizeKb: 412,
    uploadedAt: "2026-10-18",
  },
  {
    id: "doc-4",
    title: "12th Intermediate Certificate",
    category: "12th Certificate",
    fileName: "bseb_12th_marksheet.pdf",
    fileSizeKb: 385,
    uploadedAt: "2026-10-18",
  },
  {
    id: "doc-5",
    title: "B.Sc. (Hons.) Graduation Degree",
    category: "Graduation Certificate",
    fileName: "graduation_degree_provisional.pdf",
    fileSizeKb: 640,
    uploadedAt: "2026-10-20",
  },
  {
    id: "doc-6",
    title: "OBC Non-Creamy Layer Certificate",
    category: "Category Certificate",
    fileName: "obc_ncl_central_2026.pdf",
    fileSizeKb: 510,
    expiryDate: "2027-03-31",
    uploadedAt: "2026-04-10",
  },
  {
    id: "doc-7",
    title: "Bihar Domicile Residence Certificate",
    category: "Domicile",
    fileName: "bihar_niwas_praman_patra.pdf",
    fileSizeKb: 295,
    uploadedAt: "2026-09-02",
  },
];

export const DEFAULT_NOTIFICATIONS: UserNotification[] = [
  {
    id: "notif-1",
    title: "RRB NTPC 2026 Closing Soon",
    message: "Last date to apply for RRB NTPC Graduate Level (DEMO) is 09 Dec 2026.",
    type: "DEADLINE",
    read: false,
    createdAt: "2026-12-01T08:00:00Z",
    href: "/jobs/rrb-ntpc-graduate-2026",
  },
  {
    id: "notif-2",
    title: "SSC CGL 2026 Eligibility Matched",
    message: "Your profile matches SSC CGL 2026 (OBC relaxation applied).",
    type: "SYSTEM",
    read: false,
    createdAt: "2026-11-30T14:20:00Z",
    href: "/eligibility",
  },
  {
    id: "notif-3",
    title: "BPSC 71st CCE Applications Open",
    message: "2,035 demo vacancies open until 22 Dec 2026.",
    type: "DEADLINE",
    read: true,
    createdAt: "2026-11-20T09:00:00Z",
    href: "/jobs/bpsc-71st-cce-2026",
  },
];

export const DEFAULT_BOOKMARKS: string[] = [
  "rec-ssc-cgl-2026",
  "rec-bpsc-71-cce",
  "rec-bssc-4-cgl",
];

export const DEFAULT_SETTINGS: AppSettings = {
  compactCards: false,
  reducedMotion: false,
  showDemoBanner: true,
  deadlineReminderDays: 7,
  demoAdminMode: true,
};
