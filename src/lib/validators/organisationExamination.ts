import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(80, "Slug must not exceed 80 characters.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, numbers, and hyphens only.");

const optionalUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid http/https URL.")
  .refine((u) => u.startsWith("http://") || u.startsWith("https://"), "URL must use http or https.")
  .optional()
  .nullable()
  .or(z.literal(""));

export const requiredUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid http/https URL.")
  .refine((u) => u.startsWith("http://") || u.startsWith("https://"), "URL must use http or https.");

export const organisationCreateSchema = z.object({
  name: z.string().trim().min(2, "Organisation name is required.").max(160),
  slug: slugSchema,
  shortName: z.string().trim().min(2, "Short name is required.").max(40),
  type: z.string().trim().min(2, "Organisation type is required.").max(80),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(2000),
  website: requiredUrlSchema,
  portalUrl: optionalUrlSchema,
  logoUrl: optionalUrlSchema,
  headquarters: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().max(80).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  contactInfo: z.string().trim().max(300).optional().nullable(),
  officialSourceUrl: optionalUrlSchema,
  sourceTitle: z.string().trim().max(200).optional().nullable(),
  sourceMetadata: z.string().trim().max(400).optional().nullable(),
  verificationStatus: z.enum(["VERIFIED", "UNVERIFIED", "ILLUSTRATIVE_DEMO"]).default("UNVERIFIED"),
  verificationNotes: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const organisationUpdateSchema = organisationCreateSchema.partial();

export const examinationCategoryEnum = z.enum([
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
]);

export const examinationCreateSchema = z.object({
  organizationId: z.string().trim().min(1, "Parent organisation is required."),
  name: z.string().trim().min(2, "Examination name is required.").max(180),
  slug: slugSchema,
  shortName: z.string().trim().min(2, "Short name is required.").max(50),
  category: examinationCategoryEnum,
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(2000),
  frequency: z.string().trim().min(2).max(60).default("Annual"),
  conductingAuthority: z.string().trim().max(160).optional().nullable(),
  examUrl: optionalUrlSchema,
  notificationPortalUrl: optionalUrlSchema,
  syllabusUrl: optionalUrlSchema,
  resultPortalUrl: optionalUrlSchema,
  examType: z.string().trim().max(80).optional().nullable(),
  examMode: z.string().trim().max(80).optional().nullable(),
  languageAvailability: z.string().trim().max(160).optional().nullable(),
  defaultQualification: z.string().trim().max(80).optional().nullable(),
  defaultSelectionTemplate: z.string().trim().max(120).optional().nullable(),
  defaultSyllabusRef: z.string().trim().max(160).optional().nullable(),
  sourceMetadata: z.string().trim().max(400).optional().nullable(),
  verificationStatus: z.enum(["VERIFIED", "UNVERIFIED", "ILLUSTRATIVE_DEMO"]).default("UNVERIFIED"),
  verificationNotes: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const examinationUpdateSchema = examinationCreateSchema.partial().extend({
  confirmParentReassignment: z.boolean().optional(),
});

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
