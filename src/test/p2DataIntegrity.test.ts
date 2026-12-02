// @vitest-environment node
import "dotenv/config";
import { describe, expect, it } from "vitest";
import { getPrismaClient } from "@/lib/db/prisma";

describe("P2 Recruitment Data Completeness & Integrity", () => {
  const prisma = getPrismaClient();

  it("ensures every recruitment has relational posts, custom stages, and zero ILLUSTRATIVE_DEMO sources or demo cutoffs", async () => {
    const [
      recruitments,
      demoCutoffs,
      demoSources,
      posts,
      syllabi,
    ] = await Promise.all([
      prisma.recruitment.findMany({
        where: {
          NOT: [
            { id: { startsWith: "test-" } },
            { slug: { contains: "e2e" } },
          ],
        },
        include: {
          _count: { select: { posts: true, stages: true, dates: true, sources: true } },
        },
      }),
      prisma.recruitmentCutoff.count({ where: { isDemoData: true } }),
      prisma.officialSource.count({ where: { status: "ILLUSTRATIVE_DEMO" } }),
      prisma.recruitmentPost.findMany({ select: { recruitmentId: true, slug: true } }),
      prisma.syllabus.findMany({ include: { recruitment: true, examination: true } }),
    ]);

    expect(recruitments.length).toBeGreaterThanOrEqual(23);
    expect(demoCutoffs).toBe(0);
    expect(demoSources).toBe(0);

    for (const r of recruitments) {
      expect(r._count.posts).toBeGreaterThanOrEqual(1);
      expect(r._count.stages).toBeGreaterThanOrEqual(2);
      expect(r._count.dates).toBeGreaterThanOrEqual(1);
      expect(r._count.sources).toBeGreaterThanOrEqual(1);
    }

    // No duplicate (recruitmentId, slug) posts
    const seenPosts = new Set<string>();
    for (const p of posts) {
      const key = `${p.recruitmentId}::${p.slug}`;
      expect(seenPosts.has(key)).toBe(false);
      seenPosts.add(key);
    }

    // All syllabi match their recruitment's examinationId
    for (const s of syllabi) {
      if (s.recruitment) {
        expect(s.recruitment.examinationId).toBe(s.examinationId);
      }
    }
  });
});
