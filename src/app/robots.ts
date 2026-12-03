import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/jobs", "/calendar", "/eligibility", "/syllabus", "/intelligence"],
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/verify-email",
          "/profile",
          "/settings",
          "/settings/",
          "/applications",
          "/documents",
          "/my-jobs",
          "/my-jobs/",
          "/dashboard",
          "/workspace",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
