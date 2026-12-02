// @vitest-environment jsdom
import "dotenv/config";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { SalaryCalculatorWidget } from "@/components/jobs/SalaryCalculatorWidget";
import { calculateDeterministicSalary } from "@/lib/salaryCalculator";
import type { RecruitmentPost } from "@/types/examprofile";

vi.mock("next/navigation", () => ({
  usePathname: () => "/jobs/ssc-cgl-2026",
  useRouter: () => ({ push: vi.fn() }),
}));

const MOCK_POSTS: RecruitmentPost[] = [
  {
    id: "post-aso",
    recruitmentId: "rec-ssc-cgl-2026",
    slug: "aso-css",
    postName: "Assistant Section Officer (CSS)",
    department: "DoPT",
    ministry: "Ministry of Personnel",
    postingLocations: "New Delhi",
    responsibilities: "Policy work",
    promotionHierarchy: ["ASO", "SO"],
    salary: {
      payLevel: "Level 7",
      basicPay: 44900,
      allowances: "DA, HRA, TA",
      deductions: "NPS, CGHS",
      grossSalaryEstimate: 81000,
      inHandSalaryEstimate: 71000,
      isEstimate: true,
      source: "7th CPC Level 7",
      verificationStatus: "VERIFIED",
    },
    vacancy: {
      ur: 100,
      obc: 50,
      ews: 20,
      sc: 30,
      st: 15,
      pwbd: 5,
      total: 215,
      source: "SSC Notice",
      verificationStatus: "VERIFIED",
    },
    eligibility: {
      version: "2026.1",
      minAge: 20,
      maxAge: 30,
      ageReferenceDate: "2026-08-01",
      qualification: "Graduate",
      requiredEducation: "GRADUATE",
      postSpecificNotes: [],
      source: "SSC Notice",
      verificationStatus: "VERIFIED",
    },
  },
  {
    id: "post-ta",
    recruitmentId: "rec-ssc-cgl-2026",
    slug: "tax-assistant",
    postName: "Tax Assistant (CBDT)",
    department: "CBDT",
    ministry: "Ministry of Finance",
    postingLocations: "All India",
    responsibilities: "Tax administration",
    promotionHierarchy: ["TA", "Inspector"],
    salary: {
      payLevel: "Level 4",
      basicPay: 25500,
      allowances: "DA, HRA, TA",
      deductions: "NPS, CGHS",
      grossSalaryEstimate: 48000,
      inHandSalaryEstimate: 42000,
      isEstimate: true,
      source: "7th CPC Level 4",
      verificationStatus: "VERIFIED",
    },
    vacancy: {
      ur: 300,
      obc: 150,
      ews: 60,
      sc: 90,
      st: 45,
      pwbd: 10,
      total: 645,
      source: "SSC Notice",
      verificationStatus: "VERIFIED",
    },
    eligibility: {
      version: "2026.1",
      minAge: 18,
      maxAge: 27,
      ageReferenceDate: "2026-08-01",
      qualification: "Graduate",
      requiredEducation: "GRADUATE",
      postSpecificNotes: [],
      source: "SSC Notice",
      verificationStatus: "VERIFIED",
    },
  },
];

describe("Critical UI Regression & Salary Calculator Restoration", () => {
  it("calculates post-specific salary and updates when switching post and city class", () => {
    render(
      <SalaryCalculatorWidget
        basicPay={25500}
        payLevel="Level 4"
        posts={MOCK_POSTS}
      />
    );

    const level7X = calculateDeterministicSalary({
      basicPay: 44900,
      payLevel: "Level 7",
      cityClass: "X",
    });
    expect(
      screen.getByText(`₹${level7X.officialBasicPay.toLocaleString("en-IN")}`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(`₹${level7X.estimatedInHandPay.toLocaleString("en-IN")}`)
    ).toBeInTheDocument();

    // Switch post to Tax Assistant (Level 4, 25500)
    fireEvent.change(screen.getByLabelText("Select post for salary calculation"), {
      target: { value: "post-ta" },
    });

    const level4X = calculateDeterministicSalary({
      basicPay: 25500,
      payLevel: "Level 4",
      cityClass: "X",
    });
    expect(
      screen.getByText(`₹${level4X.officialBasicPay.toLocaleString("en-IN")}`)
    ).toBeInTheDocument();

    // Switch city class to Z (10% HRA)
    fireEvent.change(screen.getByLabelText("Select posting city class"), {
      target: { value: "Z" },
    });
    const level4Z = calculateDeterministicSalary({
      basicPay: 25500,
      payLevel: "Level 4",
      cityClass: "Z",
    });
    expect(
      screen.getByText(`₹${level4Z.hraAmount.toLocaleString("en-IN")}`)
    ).toBeInTheDocument();
  });

  it("shows explicit limitation notice when official basic pay is unavailable", () => {
    render(<SalaryCalculatorWidget basicPay={0} payLevel="Pay Level N/A" posts={[]} />);
    expect(
      screen.getByText(/Official basic pay for this selection is currently unavailable/i)
    ).toBeInTheDocument();
  });
});
