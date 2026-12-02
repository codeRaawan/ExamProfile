import { describe, expect, it } from "vitest";
import { RECRUITMENTS } from "@/data/recruitments";
import { getPostsForRecruitment, POST_CUTOFFS } from "@/data/posts";

describe("Post Intelligence & Cutoff Separation", () => {
  it("provides multiple distinct post profiles under SSC CGL 2026", () => {
    const sscCgl = RECRUITMENTS.find((r) => r.slug === "ssc-cgl-2026")!;
    const posts = getPostsForRecruitment(sscCgl);
    expect(posts.length).toBeGreaterThanOrEqual(5);
    expect(posts.some((p) => p.postName.includes("Assistant Section Officer"))).toBe(true);
    expect(posts.some((p) => p.postName.includes("Income Tax"))).toBe(true);
    expect(posts.some((p) => p.postName.includes("Auditor"))).toBe(true);
  });

  it("separates exam-level qualifying cutoffs from post-specific allocation cutoffs and preserves null", () => {
    const prelims = POST_CUTOFFS.filter((c) => c.classification === "PRELIMS");
    const postAlloc = POST_CUTOFFS.filter((c) => c.classification === "POST_ALLOCATION");
    const missingCutoff = POST_CUTOFFS.find((c) => c.cutoffValue === null);

    expect(prelims.every((c) => c.postId === null)).toBe(true);
    expect(postAlloc.every((c) => c.postId !== null)).toBe(true);
    expect(missingCutoff).toBeDefined();
    expect(missingCutoff?.cutoffValue).toBeNull();
  });
});
