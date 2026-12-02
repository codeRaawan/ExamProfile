import { describe, expect, it } from "vitest";
import { RECRUITMENT_TEMPLATES } from "@/lib/cms/templates";
import { executeCmsImport, validateTargetContext } from "@/lib/cms/importer";

describe("Admin Restructuring — Context-Aware JSON Import & Section Isolation", () => {
  it("rejects mismatched organisation, examination, or cycle context", () => {
    const doc = structuredClone(RECRUITMENT_TEMPLATES[0].exampleJson);
    doc.examination_id = "exam-ssc-cgl";
    doc.recruitment_cycle_id = "rec-ssc-cgl-2026";
    doc.recruitment!.organization_id = "org-ssc";

    const ok = validateTargetContext({
      doc,
      targetOrganizationId: "org-ssc",
      targetExaminationId: "exam-ssc-cgl",
      targetCycleId: "rec-ssc-cgl-2026",
      mode: "PARTIAL_UPDATE",
    });
    expect(ok.valid).toBe(true);

    const mismatch = validateTargetContext({
      doc,
      targetOrganizationId: "org-bpsc",
      targetExaminationId: "exam-bpsc-cce",
      targetCycleId: "rec-bpsc-71-cce",
      mode: "PARTIAL_UPDATE",
    });
    expect(mismatch.valid).toBe(false);
    expect(mismatch.errors.length).toBe(3);
  });

  it("supports REPLACE_SELECTED_SECTION without overwriting unrelated sections", () => {
    const base = structuredClone(RECRUITMENT_TEMPLATES[0].exampleJson);
    const created = executeCmsImport({
      doc: base,
      mode: "CREATE",
      selectedSections: ["recruitment", "posts", "vacancies", "salary", "eligibility"],
      existingRecruitments: [],
      existingPosts: [],
      fileName: "base.json",
      adminUser: "admin@examprofile.in",
    });

    const patch = structuredClone(base);
    patch.posts![0].vacancies!.total = 777;
    patch.posts![0].salary!.basic_pay = 88888;

    const replaced = executeCmsImport({
      doc: patch,
      mode: "REPLACE_SELECTED_SECTION",
      selectedSections: ["vacancies"],
      existingRecruitments: [created.recruitment],
      existingPosts: created.posts,
      fileName: "vac-only.json",
      adminUser: "admin@examprofile.in",
    });

    expect(replaced.posts[0].vacancy.total).toBe(777);
    expect(replaced.posts[0].salary.basicPay).toBe(44900);
  });
});
