import { describe, expect, it } from "vitest";
import { RECRUITMENTS } from "@/data/recruitments";
import { ORGANIZATIONS } from "@/data/organizations";
import { EXAMINATIONS } from "@/data/examinations";
import { DEFAULT_JOB_FILTERS, filterAndSortRecruitments } from "@/lib/jobFilters";
import { applicationFormSchema, userProfileSchema } from "@/lib/validation";
import { readFromStorage, writeToStorage } from "@/lib/storage";

describe("Search, Filters, Validation, and Local Persistence", () => {
  it("includes at least 20 structured demonstration recruitments", () => {
    expect(RECRUITMENTS.length).toBeGreaterThanOrEqual(20);
  });

  it("filters recruitments by search query and category", () => {
    const bpscJobs = filterAndSortRecruitments(
      RECRUITMENTS,
      { ...DEFAULT_JOB_FILTERS, search: "BPSC", categories: ["BPSC"] },
      ORGANIZATIONS,
      EXAMINATIONS
    );
    expect(bpscJobs.length).toBeGreaterThanOrEqual(1);
    expect(bpscJobs.every((j) => j.category === "BPSC")).toBe(true);
  });

  it("sorts recruitments by highest vacancies", () => {
    const sorted = filterAndSortRecruitments(
      RECRUITMENTS,
      { ...DEFAULT_JOB_FILTERS, sortBy: "VACANCIES_DESC" },
      ORGANIZATIONS,
      EXAMINATIONS
    );
    expect(sorted[0].totalVacancies).toBeGreaterThanOrEqual(sorted[1].totalVacancies);
  });

  it("validates user profile and application status transitions with Zod", () => {
    const validApp = applicationFormSchema.safeParse({
      recruitmentId: "rec-ssc-cgl-2026",
      status: "ADMIT_CARD_RELEASED",
      applicationNumber: "APP123",
      registrationNumber: "REG456",
      applicationDate: "2026-11-20",
      feePaid: 100,
      notes: "Ready",
      attachedDocIds: ["doc-1"],
    });
    expect(validApp.success).toBe(true);

    const invalidProfile = userProfileSchema.safeParse({
      fullName: "A",
      email: "bad-email",
      dateOfBirth: "2000-01-01",
      category: "UR",
      gender: "Male",
      domicileState: "Bihar",
      nationality: "Indian",
      highestQualification: "GRADUATE",
      qualificationCompletionDate: "2022-06-01",
      additionalQualifications: [],
      preferredExams: [],
      preferredStates: [],
      isPwbd: false,
    });
    expect(invalidProfile.success).toBe(false);
  });

  it("persists and reads state from localStorage safely", () => {
    writeToStorage("test_key_ep", { status: "APPLIED", fee: 100 });
    const readBack = readFromStorage("test_key_ep", { status: "NONE", fee: 0 });
    expect(readBack).toEqual({ status: "APPLIED", fee: 100 });
  });
});
