import { z } from "zod";

export const socialCategorySchema = z.enum(["UR", "OBC", "EWS", "SC", "ST"]);

export const educationLevelSchema = z.enum([
  "TENTH",
  "TWELFTH",
  "DIPLOMA",
  "GRADUATE",
  "POST_GRADUATE",
  "PHD",
]);

export const applicationStatusSchema = z.enum([
  "INTERESTED",
  "NOT_APPLIED",
  "APPLIED",
  "ADMIT_CARD_RELEASED",
  "EXAMINATION_SCHEDULED",
  "APPEARED",
  "RESULT_AWAITED",
  "SELECTED",
  "REJECTED",
]);

export const userProfileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .or(z.literal("")),
  category: socialCategorySchema,
  gender: z.enum(["Male", "Female", "Other", ""]),
  domicileState: z.string().min(2, "Select or enter domicile state").or(z.literal("")),
  nationality: z.string().min(2, "Nationality is required"),
  highestQualification: educationLevelSchema,
  qualificationCompletionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .or(z.literal("")),
  additionalQualifications: z.array(z.string()),
  preferredExams: z.array(
    z.enum([
      "SSC",
      "UPSC",
      "RAILWAY",
      "BANKING",
      "BPSC",
      "BIHAR_STATE",
      "OTHER_STATE_PSC",
      "DEFENCE",
      "TEACHING",
      "PSU",
    ])
  ),
  preferredStates: z.array(z.string()),
  isPwbd: z.boolean(),
});

export const applicationFormSchema = z.object({
  recruitmentId: z.string().min(1, "Select a recruitment"),
  status: applicationStatusSchema,
  applicationNumber: z.string().max(60),
  registrationNumber: z.string().max(60),
  applicationDate: z.string(),
  feePaid: z.coerce.number().min(0, "Fee cannot be negative"),
  notes: z.string().max(1000),
  attachedDocIds: z.array(z.string()),
});

export const adminRecruitmentSchema = z.object({
  title: z.string().min(4, "Title is required"),
  year: z.coerce.number().min(2020).max(2035),
  advtNumber: z.string().min(2, "Advertisement number is required"),
  examinationId: z.string().min(1, "Select an examination"),
  department: z.string().min(2, "Department is required"),
  state: z.string().min(2, "State is required"),
  status: z.enum(["UPCOMING", "ACTIVE", "CLOSED", "RESULT_ANNOUNCED", "ARCHIVED"]),
  totalVacancies: z.coerce.number().min(1, "Vacancies must be at least 1"),
  payLevel: z.string().min(1, "Pay level is required"),
  basicPay: z.coerce.number().min(1000),
  applicationStart: z.string().min(10),
  applicationEnd: z.string().min(10),
  examDateText: z.string().min(2),
  summary: z.string().min(10),
});
