import { describe, expect, it } from "vitest";
import { RECRUITMENT_TEMPLATES } from "@/lib/cms/templates";
import { validateCmsJson } from "@/lib/cms/validator";
import { migrateCmsDocumentToLatest } from "@/lib/cms/schema";
import {
  cloneRecruitmentCycle,
  compareRecruitmentYears,
  executeCmsImport,
} from "@/lib/cms/importer";
import { RECRUITMENTS } from "@/data/recruitments";
import { getPostsForRecruitment } from "@/data/posts";

describe("JSON-Driven Recruitment Studio CMS", () => {
  it("validates all 10 recruitment templates cleanly", () => {
    expect(RECRUITMENT_TEMPLATES.length).toBe(10);
    for (const tpl of RECRUITMENT_TEMPLATES) {
      const report = validateCmsJson(JSON.stringify(tpl.exampleJson), { mode: "CREATE" });
      expect(report.validSyntax).toBe(true);
      expect(report.validSchema).toBe(true);
      expect(report.errors.length).toBe(0);
    }
  });

  it("rejects malformed JSON and unsupported unknown fields explicitly", () => {
    const badSyntax = validateCmsJson('{ "schema_version": "2.0", ');
    expect(badSyntax.validSyntax).toBe(false);
    expect(badSyntax.errors[0].level).toBe(1);

    const unknownFieldDoc = {
      ...RECRUITMENT_TEMPLATES[0].exampleJson,
      unsupported_extra_field: "should-fail",
    };
    const strictRes = validateCmsJson(JSON.stringify(unknownFieldDoc));
    expect(strictRes.validSchema).toBe(false);
    expect(strictRes.errors[0].level).toBe(2);
  });

  it("preserves null vacancies/cutoffs without converting to zero and detects duplicate post slugs", () => {
    const doc = structuredClone(RECRUITMENT_TEMPLATES[0].exampleJson);
    doc.posts![0].vacancies!.pwbd = null;
    doc.cutoffs![0].marks = null;

    const validNullReport = validateCmsJson(JSON.stringify(doc));
    expect(validNullReport.errors.length).toBe(0);
    expect(validNullReport.parsed?.cutoffs?.[0].marks).toBeNull();

    // Duplicate post_slug
    doc.posts!.push({ ...doc.posts![0] });
    const dupReport = validateCmsJson(JSON.stringify(doc));
    expect(dupReport.errors.some((e) => e.level === 4)).toBe(true);
  });

  it("imports SSC CGL 2026 without modifying SSC CGL 2025 and prevents duplicate posts on repeated updates", () => {
    const ssc2025 = {
      ...RECRUITMENTS[0],
      id: "ssc-cgl-2025",
      slug: "ssc-cgl-2025",
      year: 2025,
      title: "SSC CGL 2025",
    };
    const doc2026 = structuredClone(RECRUITMENT_TEMPLATES[0].exampleJson);
    doc2026.recruitment_cycle_id = "ssc-cgl-2026-new";
    doc2026.recruitment!.year = 2026;
    doc2026.recruitment!.title = "SSC CGL 2026";

    const createRes = executeCmsImport({
      doc: doc2026,
      mode: "CREATE",
      selectedSections: ["recruitment", "posts"],
      existingRecruitments: [ssc2025],
      existingPosts: [],
      fileName: "ssc-cgl-2026.json",
      adminUser: "admin@examprofile.in",
    });

    expect(createRes.recruitment.id).toBe("ssc-cgl-2026-new");
    expect(ssc2025.year).toBe(2025); // 2025 untouched

    // Repeated UPDATE must not duplicate posts
    const repeatRes = executeCmsImport({
      doc: doc2026,
      mode: "UPDATE",
      selectedSections: ["recruitment", "posts"],
      existingRecruitments: [ssc2025, createRes.recruitment],
      existingPosts: createRes.posts,
      fileName: "ssc-cgl-2026-v2.json",
      adminUser: "admin@examprofile.in",
    });
    expect(repeatRes.posts.length).toBe(createRes.posts.length);
  });

  it("PARTIAL_UPDATE of vacancies does not modify salary or eligibility", () => {
    const baseDoc = structuredClone(RECRUITMENT_TEMPLATES[0].exampleJson);
    const initial = executeCmsImport({
      doc: baseDoc,
      mode: "CREATE",
      selectedSections: ["recruitment", "posts", "vacancies", "salary", "eligibility"],
      existingRecruitments: [],
      existingPosts: [],
      fileName: "init.json",
      adminUser: "admin@examprofile.in",
    });

    const partialDoc = structuredClone(baseDoc);
    partialDoc.posts![0].vacancies!.total = 999;
    partialDoc.posts![0].salary!.basic_pay = 99999; // Should be ignored!
    partialDoc.posts![0].eligibility!.max_age = 45; // Should be ignored!

    const partialRes = executeCmsImport({
      doc: partialDoc,
      mode: "PARTIAL_UPDATE",
      selectedSections: ["vacancies"],
      existingRecruitments: [initial.recruitment],
      existingPosts: initial.posts,
      fileName: "vac-revision.json",
      adminUser: "admin@examprofile.in",
    });

    expect(partialRes.posts[0].vacancy.total).toBe(999);
    expect(partialRes.posts[0].salary.basicPay).toBe(44900); // Unchanged
    expect(partialRes.posts[0].eligibility.maxAge).toBe(30); // Unchanged
  });

  it("clones previous year as unverified draft and compares years accurately", () => {
    const ssc2026 = RECRUITMENTS.find((r) => r.slug === "ssc-cgl-2026")!;
    const posts2026 = getPostsForRecruitment(ssc2026);
    const cloned = cloneRecruitmentCycle({
      source: ssc2026,
      sourcePosts: posts2026,
      targetYear: 2027,
      targetCycleId: "ssc-cgl-2027",
      copyPosts: true,
      copyStages: true,
      copyEligibilityTemplates: true,
      copySalaryStructure: true,
    });

    expect(cloned.recruitment.verificationStatus).toBe("UNVERIFIED");
    expect(cloned.recruitment.vacancies.length).toBe(0);
    expect(cloned.posts[0].vacancy.total).toBeNull();

    const diff = compareRecruitmentYears(ssc2026, posts2026, cloned.recruitment, cloned.posts);
    expect(diff.addedPosts.length).toBe(0);
    expect(diff.removedPosts.length).toBe(0);
  });

  it("migrates legacy 1.0 JSON documents to 2.0 explicitly", () => {
    const legacy = {
      ...RECRUITMENT_TEMPLATES[0].exampleJson,
      schema_version: "1.0",
    } as Record<string, unknown>;
    delete legacy.workflow_state;
    delete legacy.syllabus;

    const { migrated, appliedSteps } = migrateCmsDocumentToLatest(legacy);
    expect(migrated.schema_version).toBe("2.0");
    expect(migrated.workflow_state).toBe("DRAFT");
    expect(appliedSteps.length).toBe(2);
  });
});
