// @vitest-environment node
import "dotenv/config";
import { describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";

describe("23-Recruitment Profile & DRPE Backward Compatibility Regression", () => {
  it("verifies all 23 PostgreSQL recruitments have valid DRPE publishedConfig, salary, and relational backing", async () => {
    const prisma = getPrismaClient();
    const recs = await prisma.recruitment.findMany({
      include: {
        profileConfig: true,
        _count: {
          select: {
            posts: true,
            dates: true,
            stages: true,
            sources: true,
          },
        },
      },
      orderBy: { slug: "asc" },
    });

    expect(recs).toHaveLength(23);
    for (const r of recs) {
      expect(r.basicPay).toBeGreaterThan(0);
      expect(r._count.posts).toBeGreaterThanOrEqual(1);
      expect(r._count.dates).toBeGreaterThanOrEqual(1);
      expect(r._count.stages).toBeGreaterThanOrEqual(1);
      expect(r._count.sources).toBeGreaterThanOrEqual(1);
      expect(r.profileConfig?.workflowStatus).toBe("PUBLISHED");
      const doc = r.profileConfig?.publishedConfig as {
        layout?: { tabs?: Array<{ id: string; title: string; visible: boolean; enabled: boolean }> };
      } | null;
      expect(doc?.layout?.tabs?.length ?? 0).toBeGreaterThanOrEqual(3);
    }
  });
});
