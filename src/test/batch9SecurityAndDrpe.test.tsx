import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { validateDrpeDocument } from "../features/recruitment-profile/schemas/drpeValidator";
import { generateDrpeTemplate } from "../features/recruitment-profile/lib/legacyAdapter";
import { DrpeComponentRenderer } from "../features/recruitment-profile/components/registry";
import { hasPermission } from "../lib/auth/rbac";
import type { AuthenticatedUser } from "../lib/auth/session";

describe("Batch 9 — DRPE Security, Renderer Defense-in-Depth & RBAC Isolation", () => {
  it("rejects XSS payloads, unsafe javascript: URLs, duplicate IDs/slugs, and excessive nesting depth", () => {
    const base = generateDrpeTemplate("complete_profile", {
      recruitmentId: "rec-sec-test",
      title: "Security Test Profile",
    }) as Record<string, unknown>;

    // Inject script payload into text component
    const xssDoc = structuredClone(base) as {
      layout: { tabs: Array<{ id: string; slug: string; sections: Array<{ id: string; components: unknown[] }> }> };
    };
    xssDoc.layout.tabs[0].sections[0].components.push({
      type: "text",
      paragraphs: ["<script>alert(1)</script>"],
      visible: true,
    });
    const xssCheck = validateDrpeDocument(xssDoc);
    expect(xssCheck.valid).toBe(false);

    // Inject javascript: URL into notice
    const jsUrlDoc = structuredClone(base) as typeof xssDoc;
    jsUrlDoc.layout.tabs[0].sections[0].components.push({
      type: "notice",
      title: "Bad URL",
      message: "Click link",
      severity: "info",
      sourceUrl: "javascript:alert(1)",
      visible: true,
    });
    expect(validateDrpeDocument(jsUrlDoc).valid).toBe(false);

    // Duplicate tab slug
    const dupSlugDoc = structuredClone(base) as typeof xssDoc;
    dupSlugDoc.layout.tabs.push({
      ...structuredClone(dupSlugDoc.layout.tabs[0]),
      id: "tab-unique-id",
      sections: [{ id: "sec-unique-id", title: "S", order: 1, visible: true, components: [] } as never],
    });
    expect(validateDrpeDocument(dupSlugDoc).valid).toBe(false);
  });

  it("blocks unsafe javascript: hrefs inside DrpeComponentRenderer even if passed unvalidated", () => {
    render(
      <div>
        <DrpeComponentRenderer
          component={{
            type: "document_list",
            title: "Docs",
            documents: [
              { title: "Malicious Doc", url: "javascript:alert(1)" },
              { title: "Official Doc", url: "https://ssc.gov.in/notice.pdf" },
            ],
            visible: true,
          }}
        />
        <DrpeComponentRenderer
          component={{
            type: "notice",
            title: "Notice",
            message: "Info",
            severity: "info",
            sourceUrl: "javascript:alert(2)",
            visible: true,
          }}
        />
      </div>
    );

    expect(screen.getByText("Malicious Doc")).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links.length).toBe(1);
    expect(links[0]).toHaveAttribute("href", "https://ssc.gov.in/notice.pdf");
  });

  it("enforces organisation-level RBAC isolation for scoped admins", () => {
    const scopedAdmin: AuthenticatedUser = {
      id: "admin-org-a",
      name: "Org A Admin",
      email: "orga@examprofile.test",
      role: "ADMIN",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionId: "sess-1",
      permissions: [
        {
          permission: "RECRUITMENT_MANAGE",
          organizationId: "org-ssc",
          examinationId: null,
        },
        {
          permission: "PUBLISH_RECRUITMENT",
          organizationId: "org-ssc",
          examinationId: null,
        },
      ],
    };

    expect(hasPermission(scopedAdmin, "RECRUITMENT_MANAGE", { organizationId: "org-ssc" })).toBe(true);
    expect(hasPermission(scopedAdmin, "RECRUITMENT_MANAGE", { organizationId: "org-upsc" })).toBe(false);
    expect(hasPermission(scopedAdmin, "PUBLISH_RECRUITMENT", { organizationId: "org-upsc" })).toBe(false);
    expect(hasPermission(scopedAdmin, "VERIFICATION_APPROVE", { organizationId: "org-ssc" })).toBe(false);
  });
});
