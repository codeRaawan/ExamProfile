import { z } from "zod";

export const SUPPORTED_DRPE_SCHEMA_VERSIONS = ["1.0.0"] as const;

export const APPROVED_COMPONENT_TYPES = [
  "hero",
  "stat_cards",
  "text",
  "table",
  "data_grid",
  "post_list",
  "accordion",
  "category_breakdown",
  "timeline",
  "notice",
  "document_list",
  "comparison",
  "nested_sections",
] as const;

export type DrpeComponentType = (typeof APPROVED_COMPONENT_TYPES)[number];

export const SUPPORTED_LUCIDE_ICONS = [
  "file-text",
  "briefcase",
  "users",
  "shield-check",
  "list-checks",
  "bar-chart-3",
  "calendar",
  "folder-open",
  "heart-pulse",
  "activity",
  "keyboard",
  "map-pin",
  "award",
  "book-open",
  "scale",
  "sparkles",
  "info",
  "bell",
  "layers",
  "check-circle-2",
  "building-2",
  "compass",
  "clock",
] as const;

export type SupportedLucideIcon = (typeof SUPPORTED_LUCIDE_ICONS)[number];

export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .refine(isSafeUrl, "URL must be a valid http(s) URL or relative path.");

export function containsUnsafePayload(text: string): boolean {
  return /<\s*script|javascript:|onerror\s*=|onload\s*=|<\s*iframe/i.test(text);
}

export const safeTextSchema = z
  .string()
  .refine((v) => !containsUnsafePayload(v), "Executable HTML or script payloads are not permitted.");

export const drpeIdSchema = z
  .string()
  .trim()
  .min(1, "ID is required.")
  .max(80)
  .regex(/^[a-z0-9][a-z0-9-_]*$/i, "ID must start with alphanumeric and use letters, digits, - or _.");

export const drpeSourceSchema = z.object({
  id: drpeIdSchema,
  title: safeTextSchema.pipe(z.string().trim().min(2).max(200)),
  url: safeUrlSchema,
  sourceType: z.string().trim().min(2).max(60).default("OFFICIAL_NOTIFICATION"),
  publishedAt: z.string().nullable().optional(),
  lastVerifiedAt: z.string().nullable().optional(),
  verificationStatus: z
    .enum(["VERIFIED", "PENDING_REVIEW", "UNVERIFIED", "ILLUSTRATIVE_DEMO"])
    .default("PENDING_REVIEW"),
  reference: safeTextSchema.optional(),
});

// --- Component Schemas ---
const heroComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("hero"),
  title: safeTextSchema.pipe(z.string().min(1).max(200)),
  subtitle: safeTextSchema.optional(),
  badge: safeTextSchema.optional(),
  highlights: z.array(safeTextSchema).max(10).optional(),
  visible: z.boolean().default(true),
});

const statCardsComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("stat_cards"),
  title: safeTextSchema.optional(),
  items: z
    .array(
      z.object({
        label: safeTextSchema.pipe(z.string().min(1).max(80)),
        value: z.union([z.string().max(120), z.number()]),
        hint: safeTextSchema.optional(),
        tone: z.enum(["default", "violet", "success", "warning", "danger"]).optional(),
      })
    )
    .min(1)
    .max(12),
  visible: z.boolean().default(true),
});

const textComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("text"),
  title: safeTextSchema.optional(),
  paragraphs: z.array(safeTextSchema).min(1).max(20),
  visible: z.boolean().default(true),
});

const tableColumnSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: safeTextSchema.pipe(z.string().min(1).max(100)),
  align: z.enum(["left", "center", "right"]).default("left"),
  format: z.enum(["text", "number", "currency_inr", "date"]).default("text"),
});

const tableComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("table"),
  title: safeTextSchema.optional(),
  columns: z.array(tableColumnSchema).min(1).max(15),
  rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))).max(500),
  emptyMessage: safeTextSchema.optional(),
  visible: z.boolean().default(true),
});

const dataGridComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("data_grid"),
  title: safeTextSchema.optional(),
  items: z
    .array(
      z.object({
        label: safeTextSchema.pipe(z.string().min(1).max(100)),
        value: z.union([safeTextSchema, z.number()]),
        subtext: safeTextSchema.optional(),
      })
    )
    .min(1)
    .max(24),
  visible: z.boolean().default(true),
});

const postListComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("post_list"),
  title: safeTextSchema.optional(),
  posts: z
    .array(
      z.object({
        postId: z.string().optional(),
        slug: z.string().optional(),
        postName: safeTextSchema.pipe(z.string().min(1).max(160)),
        department: safeTextSchema.optional(),
        payLevel: safeTextSchema.optional(),
        vacancies: z.union([z.number(), z.string()]).optional(),
        summary: safeTextSchema.optional(),
        href: safeUrlSchema.optional(),
      })
    )
    .max(100),
  visible: z.boolean().default(true),
});

const accordionComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("accordion"),
  title: safeTextSchema.optional(),
  items: z
    .array(
      z.object({
        id: drpeIdSchema.optional(),
        heading: safeTextSchema.pipe(z.string().min(1).max(160)),
        body: safeTextSchema.pipe(z.string().min(1).max(2000)),
        defaultOpen: z.boolean().optional(),
      })
    )
    .min(1)
    .max(30),
  visible: z.boolean().default(true),
});

const categoryBreakdownComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("category_breakdown"),
  title: safeTextSchema.optional(),
  categories: z
    .array(
      z.object({
        code: safeTextSchema.pipe(z.string().min(1).max(30)),
        label: safeTextSchema.optional(),
        count: z.union([z.number(), z.string()]),
      })
    )
    .min(1)
    .max(20),
  visible: z.boolean().default(true),
});

const timelineComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("timeline"),
  title: safeTextSchema.optional(),
  events: z
    .array(
      z.object({
        label: safeTextSchema.pipe(z.string().min(1).max(140)),
        dateText: safeTextSchema.pipe(z.string().min(1).max(80)),
        status: z.enum(["completed", "active", "upcoming", "tentative"]).default("upcoming"),
        note: safeTextSchema.optional(),
      })
    )
    .min(1)
    .max(30),
  visible: z.boolean().default(true),
});

const noticeComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("notice"),
  title: safeTextSchema.pipe(z.string().min(1).max(160)),
  message: safeTextSchema.pipe(z.string().min(1).max(1500)),
  severity: z.enum(["info", "warning", "danger", "success"]).default("info"),
  sourceUrl: safeUrlSchema.optional(),
  visible: z.boolean().default(true),
});

const documentListComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("document_list"),
  title: safeTextSchema.optional(),
  documents: z
    .array(
      z.object({
        title: safeTextSchema.pipe(z.string().min(1).max(180)),
        docType: safeTextSchema.optional(),
        url: safeUrlSchema,
        publishedAt: z.string().optional(),
        verificationStatus: z.enum(["VERIFIED", "UNVERIFIED", "ILLUSTRATIVE_DEMO"]).optional(),
      })
    )
    .max(50),
  visible: z.boolean().default(true),
});

const comparisonComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("comparison"),
  title: safeTextSchema.optional(),
  subjects: z.array(safeTextSchema).min(2).max(6),
  criteria: z
    .array(
      z.object({
        label: safeTextSchema.pipe(z.string().min(1).max(100)),
        values: z.array(z.union([safeTextSchema, z.number()])),
      })
    )
    .min(1)
    .max(20),
  visible: z.boolean().default(true),
});

const nestedSectionsComponentSchema = z.object({
  id: drpeIdSchema.optional(),
  type: z.literal("nested_sections"),
  title: safeTextSchema.optional(),
  note: safeTextSchema.optional(),
  visible: z.boolean().default(true),
});

export const drpeComponentSchema = z.discriminatedUnion("type", [
  heroComponentSchema,
  statCardsComponentSchema,
  textComponentSchema,
  tableComponentSchema,
  dataGridComponentSchema,
  postListComponentSchema,
  accordionComponentSchema,
  categoryBreakdownComponentSchema,
  timelineComponentSchema,
  noticeComponentSchema,
  documentListComponentSchema,
  comparisonComponentSchema,
  nestedSectionsComponentSchema,
]);

export type DrpeComponent = z.infer<typeof drpeComponentSchema>;

export interface DrpeSection {
  id: string;
  title: string;
  description?: string;
  order: number;
  visible: boolean;
  components: DrpeComponent[];
  sections?: DrpeSection[];
  sourceRef?: string;
  verificationStatus?: "VERIFIED" | "PENDING_REVIEW" | "UNVERIFIED" | "ILLUSTRATIVE_DEMO";
  metadata?: Record<string, string | number | boolean>;
}

export const drpeSectionSchema: z.ZodType<DrpeSection> = z.lazy(() =>
  z.object({
    id: drpeIdSchema,
    title: safeTextSchema.pipe(z.string().trim().min(1).max(160)),
    description: safeTextSchema.optional(),
    order: z.number().int().min(0).max(999).default(1),
    visible: z.boolean().default(true),
    components: z.array(drpeComponentSchema).max(25).default([]),
    sections: z.array(drpeSectionSchema).max(30).optional(),
    sourceRef: z.string().max(120).optional(),
    verificationStatus: z
      .enum(["VERIFIED", "PENDING_REVIEW", "UNVERIFIED", "ILLUSTRATIVE_DEMO"])
      .optional(),
    metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  })
);

export const drpeTabSchema = z.object({
  id: drpeIdSchema,
  title: safeTextSchema.pipe(z.string().trim().min(1).max(80)),
  slug: drpeIdSchema,
  icon: z.enum(SUPPORTED_LUCIDE_ICONS).default("file-text"),
  description: safeTextSchema.optional(),
  order: z.number().int().min(0).max(999).default(1),
  visible: z.boolean().default(true),
  enabled: z.boolean().default(true),
  badge: safeTextSchema.optional(),
  sections: z.array(drpeSectionSchema).max(30).default([]),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export type DrpeTab = z.infer<typeof drpeTabSchema>;

export const drpeProfileDocumentSchema = z.object({
  schemaVersion: z.enum(SUPPORTED_DRPE_SCHEMA_VERSIONS),
  profile: z.object({
    recruitmentId: z.string().trim().min(1, "recruitmentId is required."),
    title: safeTextSchema.pipe(z.string().trim().min(2).max(200)),
    description: safeTextSchema.optional(),
    status: z
      .enum(["DRAFT", "VALIDATING", "PENDING_REVIEW", "VERIFIED", "PUBLISHED", "CORRECTION_REQUIRED", "ARCHIVED"])
      .default("DRAFT"),
  }),
  layout: z.object({
    tabs: z.array(drpeTabSchema).min(1, "At least one tab is required.").max(25),
  }),
  data: z.record(z.string(), z.unknown()).default({}),
  sources: z.array(drpeSourceSchema).default([]),
  metadata: z
    .object({
      importMode: z
        .enum([
          "CREATE",
          "UPDATE",
          "PARTIAL_UPDATE",
          "REPLACE_SELECTED_SECTION",
          "ADD_TAB",
          "UPDATE_TAB",
          "DELETE_TAB",
          "CLONE_AND_IMPORT",
        ])
        .optional(),
      createdAt: z.string().nullable().optional(),
      updatedAt: z.string().nullable().optional(),
    })
    .optional(),
});

export type DrpeProfileDocument = z.infer<typeof drpeProfileDocumentSchema>;
