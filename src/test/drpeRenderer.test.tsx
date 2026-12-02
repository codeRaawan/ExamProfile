import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { buildDrpeFromLegacyRecruitment } from "@/features/recruitment-profile/lib/legacyAdapter";
import { DynamicProfileRenderer } from "@/features/recruitment-profile/components/DynamicProfileRenderer";
import { DrpeComponentRenderer } from "@/features/recruitment-profile/components/registry";
import { RECRUITMENTS } from "@/data/recruitments";

describe("DRPE Dynamic Profile Renderer & Component Registry", () => {
  it("renders dynamic tabs, nested sections, hidden tab filtering, and safe unknown component fallback", () => {
    const doc = buildDrpeFromLegacyRecruitment(RECRUITMENTS[0]);
    doc.layout.tabs.push({
      id: "medical-standards",
      title: "Medical Standards",
      slug: "medical-standards",
      icon: "heart-pulse",
      order: 9,
      visible: true,
      enabled: true,
      sections: [
        {
          id: "med-parent",
          title: "Medical Requirements",
          order: 1,
          visible: true,
          components: [],
          sections: [
            {
              id: "med-child",
              title: "Eye Sight Criteria",
              order: 1,
              visible: true,
              components: [{ type: "text", paragraphs: ["No colour blindness."], visible: true }],
            },
          ],
        },
      ],
    });
    doc.layout.tabs.push({
      id: "hidden-internal",
      title: "Hidden Internal Tab",
      slug: "hidden-internal",
      icon: "info",
      order: 10,
      visible: false,
      enabled: true,
      sections: [],
    });

    render(<DynamicProfileRenderer document={doc} />);
    expect(screen.getByRole("tab", { name: /Medical Standards/i })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Hidden Internal Tab/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Medical Standards/i }));
    expect(screen.getByText("Eye Sight Criteria")).toBeInTheDocument();
    expect(screen.getByText("No colour blindness.")).toBeInTheDocument();

    const { container } = render(
      <DrpeComponentRenderer
        component={{ type: "unknown_widget", visible: true } as unknown as never}
      />
    );
    expect(container.textContent).toContain("Unsupported component type");
  });
});
