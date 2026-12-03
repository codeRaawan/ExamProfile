import { describe, expect, it } from "vitest";
import { validateDrpeDocument } from "../features/recruitment-profile/schemas/drpeValidator";
import { applyDrpeImport } from "../features/recruitment-profile/lib/importEngine";
import { generateDrpeTemplate } from "../features/recruitment-profile/lib/legacyAdapter";
import {
  addComponentToSection,
  addSectionToTab,
  addTableColumn,
  addTableRow,
  createCustomTab,
  deleteComponent,
  deleteSection,
  deleteTab,
  deleteTableColumn,
  deleteTableRow,
  duplicateComponent,
  duplicateSection,
  duplicateTab,
  moveComponent,
  moveSection,
  moveTab,
  moveTableRow,
  renameTableColumn,
  updateComponentAt,
  updateSectionProps,
  updateTabProps,
  updateTableCell,
} from "../features/recruitment-profile/lib/visualTabEditor";
import type { DrpeComponent, DrpeProfileDocument } from "../features/recruitment-profile/schemas/drpeSchema";

function makeBaseDoc(): DrpeProfileDocument {
  return generateDrpeTemplate("complete_profile", {
    recruitmentId: "rec-test-visual-tab",
    title: "Test Recruitment 2026",
  }) as DrpeProfileDocument;
}

describe("Visual Custom Tab Editor — Canonical DRPE Operations", () => {
  it("creates, renames, edits slug, reorders, hides/shows, duplicates, and deletes custom tabs cleanly", () => {
    const base = makeBaseDoc();
    const initialCount = base.layout.tabs.length;

    // Create custom tab
    const { doc: d1, createdTab } = createCustomTab(base);
    expect(d1.layout.tabs.length).toBe(initialCount + 1);
    expect(createdTab.title).toBe("Custom Tab");
    expect(createdTab.sections.length).toBe(1);
    expect(validateDrpeDocument(d1).valid).toBe(true);

    // Rename & edit slug
    const renamed = updateTabProps(d1, createdTab.id, {
      title: "Physical Standards",
      slug: "physical-standards",
      visible: false,
    });
    expect(renamed.error).toBeUndefined();
    const updatedTab = renamed.doc.layout.tabs.find((t) => t.id === createdTab.id)!;
    expect(updatedTab.title).toBe("Physical Standards");
    expect(updatedTab.slug).toBe("physical-standards");
    expect(updatedTab.visible).toBe(false);

    // Reject invalid or duplicate slug
    const invalidSlug = updateTabProps(renamed.doc, createdTab.id, { slug: "invalid slug!" });
    expect(invalidSlug.error).toBeDefined();

    const firstTab = renamed.doc.layout.tabs[0];
    const dupSlug = updateTabProps(renamed.doc, createdTab.id, { slug: firstTab.slug });
    expect(dupSlug.error).toBeDefined();

    // Reorder tab
    const moved = moveTab(renamed.doc, createdTab.id, -1);
    const sorted = [...moved.layout.tabs].sort((a, b) => a.order - b.order);
    expect(sorted[sorted.length - 2].id).toBe(createdTab.id);

    // Duplicate tab with unique IDs and slugs
    const { doc: d2, duplicatedTab } = duplicateTab(moved, createdTab.id);
    expect(duplicatedTab).not.toBeNull();
    expect(duplicatedTab!.id).not.toBe(createdTab.id);
    expect(duplicatedTab!.slug).not.toBe(updatedTab.slug);
    expect(validateDrpeDocument(d2).valid).toBe(true);

    // Delete tab
    const { doc: d3 } = deleteTab(d2, duplicatedTab!.id);
    expect(d3.layout.tabs.some((t) => t.id === duplicatedTab!.id)).toBe(false);

    // Protect last remaining tab
    let single = d3;
    while (single.layout.tabs.length > 1) {
      single = deleteTab(single, single.layout.tabs[single.layout.tabs.length - 1].id).doc;
    }
    const protectedAttempt = deleteTab(single, single.layout.tabs[0].id);
    expect(protectedAttempt.doc.layout.tabs.length).toBe(1);
  });

  it("manages sections (add, rename, reorder, duplicate, delete) without breaking IDs", () => {
    const base = makeBaseDoc();
    const { doc: d1, createdTab } = createCustomTab(base);

    const { doc: d2, createdSection } = addSectionToTab(d1, createdTab.id);
    expect(createdSection).not.toBeNull();

    const d3 = updateSectionProps(d2, createdTab.id, createdSection!.id, {
      title: "Height Requirements",
      description: "Category-wise physical measurements",
    });
    const tab3 = d3.layout.tabs.find((t) => t.id === createdTab.id)!;
    expect(tab3.sections.find((s) => s.id === createdSection!.id)?.title).toBe("Height Requirements");

    const d4 = moveSection(d3, createdTab.id, createdSection!.id, -1);
    const tab4 = d4.layout.tabs.find((t) => t.id === createdTab.id)!;
    expect(tab4.sections[0].id).toBe(createdSection!.id);

    const { doc: d5, duplicatedSection } = duplicateSection(d4, createdTab.id, createdSection!.id);
    expect(duplicatedSection).not.toBeNull();
    expect(duplicatedSection!.id).not.toBe(createdSection!.id);
    expect(validateDrpeDocument(d5).valid).toBe(true);

    const { doc: d6 } = deleteSection(d5, createdTab.id, duplicatedSection!.id);
    expect(
      d6.layout.tabs.find((t) => t.id === createdTab.id)!.sections.some(
        (s) => s.id === duplicatedSection!.id
      )
    ).toBe(false);
  });

  it("manages components and full table editing (columns, cells, rows) while preserving compatible metadata", () => {
    const base = makeBaseDoc();
    base.data = { customMetaPreserved: true };
    const { doc: d1, createdTab } = createCustomTab(base);
    const secId = createdTab.sections[0].id;

    // Add table component
    const { doc: d2, componentIndex } = addComponentToSection(d1, createdTab.id, secId, "table");
    const addedComp = d2.layout.tabs.find((t) => t.id === createdTab.id)!.sections[0].components[
      componentIndex
    ];
    expect(addedComp.type).toBe("table");

    // Edit table: add column, rename column, add row, update cell, move row, delete row, delete column
    let tableComp = addedComp as Extract<DrpeComponent, { type: "table" }>;
    tableComp = addTableColumn(tableComp, "Minimum Height (cm)");
    expect(tableComp.columns.length).toBe(3);
    tableComp = renameTableColumn(tableComp, 2, "Height (cm)");
    expect(tableComp.columns[2].label).toBe("Height (cm)");
    tableComp = addTableRow(tableComp);
    expect(tableComp.rows.length).toBe(2);
    tableComp = updateTableCell(tableComp, 1, tableComp.columns[0].key, "Male (UR)");
    tableComp = updateTableCell(tableComp, 1, tableComp.columns[2].key, "170");
    tableComp = moveTableRow(tableComp, 1, -1);
    expect(tableComp.rows[0][tableComp.columns[0].key]).toBe("Male (UR)");
    tableComp = deleteTableRow(tableComp, 1);
    expect(tableComp.rows.length).toBe(1);
    tableComp = deleteTableColumn(tableComp, 1);
    expect(tableComp.columns.length).toBe(2);

    const d3 = updateComponentAt(d2, createdTab.id, secId, componentIndex, tableComp);
    const d4 = moveComponent(d3, createdTab.id, secId, componentIndex, -1).doc;
    const { doc: d5, nextIndex: dupIdx } = duplicateComponent(d4, createdTab.id, secId, 0);
    expect(d5.layout.tabs.find((t) => t.id === createdTab.id)!.sections[0].components.length).toBe(3);
    const { doc: d6 } = deleteComponent(d5, createdTab.id, secId, dupIdx);
    expect(d6.layout.tabs.find((t) => t.id === createdTab.id)!.sections[0].components.length).toBe(2);

    // Unknown/extra top-level data preserved and schema valid
    expect(d6.data).toEqual({ customMetaPreserved: true });
    expect(validateDrpeDocument(d6).valid).toBe(true);
  });

  it("maintains bidirectional JSON sync, invalid JSON resilience, and custom_tab import compatibility", () => {
    const base = makeBaseDoc();
    const { doc: d1, createdTab } = createCustomTab(base);
    const { doc: d2 } = updateTabProps(d1, createdTab.id, {
      title: "Physical Standards",
      slug: "physical-standards",
    });

    // Visual -> JSON -> Visual roundtrip
    const jsonString = JSON.stringify(d2, null, 2);
    const reparsed = validateDrpeDocument(jsonString);
    expect(reparsed.valid).toBe(true);
    expect(reparsed.parsed?.layout.tabs.find((t) => t.id === createdTab.id)?.title).toBe(
      "Physical Standards"
    );

    // Invalid JSON does not produce parsed doc, leaving lastValidDoc safe
    const invalidRes = validateDrpeDocument("{ broken json ");
    expect(invalidRes.valid).toBe(false);
    expect(invalidRes.parsed).toBeNull();

    // Custom tab import compatibility (UPDATE_TAB targets only that tab)
    const customTabPayload = {
      ...createdTab,
      title: "Imported Physical Standards",
      slug: "physical-standards",
    };
    const imported = applyDrpeImport({
      mode: "UPDATE_TAB",
      existingDoc: d2,
      payload: customTabPayload,
      targetTabId: createdTab.id,
    });
    expect(imported.ok).toBe(true);
    expect(imported.mergedDocument?.layout.tabs.find((t) => t.id === createdTab.id)?.title).toBe(
      "Imported Physical Standards"
    );
    // Unrelated tabs remain untouched
    expect(imported.mergedDocument?.layout.tabs[0].id).toBe(base.layout.tabs[0].id);
  });
});
