// @vitest-environment node
import "dotenv/config";
import { describe, expect, it } from "vitest";
import {
  findPublicPostByIdOrSlug,
  findPublicRecruitmentByIdOrSlug,
  listPublicExaminations,
  listPublicOrganizations,
  listPublicPostsForRecruitment,
  listPublicRecruitments,
  listPublicSyllabiAndPapers,
} from "@/lib/db/repositories";

describe("P1 Data Architecture & Syllabus Relationships (PostgreSQL)", () => {
  it("serves organizations, examinations, recruitments, and posts directly from PostgreSQL", async () => {
    const [orgs, exams, recs] = await Promise.all([
      listPublicOrganizations(),
      listPublicExaminations(),
      listPublicRecruitments(),
    ]);
    expect(orgs.length).toBeGreaterThanOrEqual(11);
    expect(exams.length).toBeGreaterThanOrEqual(22);
    expect(recs.length).toBeGreaterThanOrEqual(23);

    const sscCgl = await findPublicRecruitmentByIdOrSlug("ssc-cgl-2026");
    expect(sscCgl?.id).toBe("rec-ssc-cgl-2026");
    expect(sscCgl?.totalVacancies).toBe(10731);

    const posts = await listPublicPostsForRecruitment("rec-ssc-cgl-2026");
    expect(posts.length).toBeGreaterThanOrEqual(7);
    const aso = await findPublicPostByIdOrSlug(posts[0].slug);
    expect(aso?.id).toBe(posts[0].id);
  });

  it("links syllabi cleanly to examinations and recruitment cycles while preserving topics", async () => {
    const { syllabi, papers } = await listPublicSyllabiAndPapers();
    expect(syllabi.length).toBeGreaterThanOrEqual(2);
    expect(papers.length).toBeGreaterThanOrEqual(4);

    const sscSyl = syllabi.find((s) => s.id === "syl-ssc-cgl-2026");
    expect(sscSyl).toBeDefined();
    expect(sscSyl?.examinationId).toBe("exam-ssc-cgl");
    expect(sscSyl?.recruitmentId).toBe("rec-ssc-cgl-2026");
    expect(sscSyl?.effectiveYear).toBe(2026);
    expect(sscSyl?.subjects.length).toBeGreaterThanOrEqual(3);
    expect(sscSyl?.subjects[0]?.topics.length).toBeGreaterThan(0);

    const bpscSyl = syllabi.find((s) => s.id === "syl-bpsc-cce-2026");
    expect(bpscSyl).toBeDefined();
    expect(bpscSyl?.examinationId).toBe("exam-bpsc-cce");
    expect(bpscSyl?.recruitmentId).toBe("rec-bpsc-71-cce");
  });
});
