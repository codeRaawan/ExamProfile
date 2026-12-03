import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/env";
import { getPrismaClient } from "@/lib/db/prisma";

const MAX_SITEMAP_URLS = 50_000;
const VALID_SLUG = /^[a-z0-9][a-z0-9-_]*$/i;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppBaseUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/jobs`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/calendar`, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/eligibility`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/syllabus`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/intelligence`, changeFrequency: "weekly", priority: 0.7 },
  ];

  try {
    const prisma = getPrismaClient();
    const recruitments = await prisma.recruitment.findMany({
      where: {
        status: { notIn: ["ARCHIVED"] },
      },
      select: {
        slug: true,
        updatedAt: true,
        profileConfig: {
          select: {
            workflowStatus: true,
            publishedConfig: true,
          },
        },
        posts: {
          select: {
            slug: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const entries: MetadataRoute.Sitemap = [...staticRoutes];

    for (const rec of recruitments) {
      if (!VALID_SLUG.test(rec.slug)) continue;
      if (
        rec.profileConfig &&
        rec.profileConfig.workflowStatus !== "PUBLISHED" &&
        !rec.profileConfig.publishedConfig
      ) {
        continue;
      }

      if (entries.length >= MAX_SITEMAP_URLS) break;
      entries.push({
        url: `${baseUrl}/jobs/${encodeURIComponent(rec.slug)}`,
        lastModified: rec.updatedAt,
        changeFrequency: "daily",
        priority: 0.85,
      });

      for (const post of rec.posts) {
        if (!VALID_SLUG.test(post.slug)) continue;
        if (entries.length >= MAX_SITEMAP_URLS) break;
        entries.push({
          url: `${baseUrl}/jobs/${encodeURIComponent(rec.slug)}/posts/${encodeURIComponent(post.slug)}`,
          lastModified: rec.updatedAt,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    }

    return entries.slice(0, MAX_SITEMAP_URLS);
  } catch {
    // Fail safely without leaking DB credentials or internal errors
    return staticRoutes;
  }
}
