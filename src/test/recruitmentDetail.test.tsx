import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { fireEvent, screen } from "@testing-library/dom";
import "@testing-library/jest-dom/vitest";
import { ExamProfileProvider } from "@/context/ExamProfileContext";
import { RecruitmentDetailClient } from "@/components/jobs/RecruitmentDetailClient";

vi.mock("next/navigation", () => ({
  usePathname: () => "/jobs/ssc-cgl-2026",
  useRouter: () => ({ push: vi.fn() }),
}));

describe("RecruitmentDetailClient", () => {
  it("renders recruitment overview and switches tabs cleanly", () => {
    render(
      <ExamProfileProvider>
        <RecruitmentDetailClient slug="ssc-cgl-2026" />
      </ExamProfileProvider>
    );

    expect(screen.getAllByText(/SSC CGL 2026/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("tab", { name: "Posts & Salary" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Posts & Salary" }));
    expect(screen.getByText(/Notified Posts & Salary Intelligence/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Important Dates" }));
    expect(screen.getByText(/Important Dates & Schedule/i)).toBeInTheDocument();
  });
});
