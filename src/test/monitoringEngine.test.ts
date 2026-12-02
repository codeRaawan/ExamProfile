import { describe, expect, it } from "vitest";
import {
  applyStudentConfirmation,
  buildConfirmationQuestion,
  computeEventFingerprint,
  isOfficialGovernmentUrl,
  matchEventToStudent,
} from "@/lib/monitoringEngine";
import { DEFAULT_APPLICATIONS, DEFAULT_BOOKMARKS } from "@/data/defaultUser";
import { OfficialRecruitmentEvent } from "@/types/examprofile";

describe("Method A Official Recruitment Monitoring & Student Confirmation Engine", () => {
  it("accepts official government/PSU domains and rejects third-party blogs", () => {
    expect(isOfficialGovernmentUrl("https://ssc.gov.in").valid).toBe(true);
    expect(isOfficialGovernmentUrl("https://bpsc.bih.nic.in").valid).toBe(true);
    expect(isOfficialGovernmentUrl("https://www.ibps.in").valid).toBe(true);
    expect(isOfficialGovernmentUrl("https://thirdparty-sarkari-blog.com").valid).toBe(false);
    expect(isOfficialGovernmentUrl("not-a-url").valid).toBe(false);
  });

  it("computes deterministic event fingerprints for duplicate announcement detection", () => {
    const fp1 = computeEventFingerprint({
      recruitmentId: "rec-ssc-cgl-2026",
      eventType: "ADMIT_CARD_RELEASED",
      title: "  SSC CGL   2026 Admit Card Out ",
      officialSourceUrl: "https://ssc.gov.in/",
    });
    const fp2 = computeEventFingerprint({
      recruitmentId: "rec-ssc-cgl-2026",
      eventType: "ADMIT_CARD_RELEASED",
      title: "ssc cgl 2026 admit card out",
      officialSourceUrl: "https://ssc.gov.in",
    });
    expect(fp1).toBe(fp2);
  });

  it("generates contextual confirmation questions for all required event types", () => {
    const admit = buildConfirmationQuestion("ADMIT_CARD_RELEASED", "SSC CGL 2026");
    expect(admit.question).toContain("Have you downloaded your admit card?");
    expect(admit.options.map((o) => o.label)).toEqual([
      "Yes, downloaded.",
      "Not yet.",
      "Not available for me.",
      "I haven't applied.",
    ]);

    const result = buildConfirmationQuestion("RESULT_DECLARED", "BPSC 71st");
    expect(result.question).toContain("Have you checked your result?");
    expect(result.options.some((o) => o.label === "Qualified.")).toBe(true);
  });

  it("notifies and prompts only students tracking the affected recruitment without repeating", () => {
    const trackedEvent: OfficialRecruitmentEvent = {
      id: "ev-test-1",
      recruitmentId: "rec-ssc-cgl-2026",
      organizationId: "org-ssc",
      sourceId: "msrc-ssc-cgl",
      officialSourceUrl: "https://ssc.gov.in",
      sourceOrganization: "SSC",
      detectionTimestamp: "2026-12-02T01:00:00Z",
      publicationTimestamp: null,
      eventType: "ADMIT_CARD_RELEASED",
      title: "SSC CGL 2026 Admit Card Released",
      summary: "Public notice",
      verificationStatus: "VERIFIED",
      eventFingerprint: "fp_test_1",
    };

    const firstMatch = matchEventToStudent({
      userId: "user-demo-1",
      event: trackedEvent,
      recruitmentTitle: "SSC CGL 2026",
      recruitmentSlug: "ssc-cgl-2026",
      applications: DEFAULT_APPLICATIONS,
      bookmarks: DEFAULT_BOOKMARKS,
      existingPrompts: [],
      existingResponses: [],
      existingNotifications: [],
    });

    expect(firstMatch.notification).not.toBeNull();
    expect(firstMatch.prompt).not.toBeNull();

    // Duplicate check: same event must NOT ask the same question again
    const secondMatch = matchEventToStudent({
      userId: "user-demo-1",
      event: trackedEvent,
      recruitmentTitle: "SSC CGL 2026",
      recruitmentSlug: "ssc-cgl-2026",
      applications: DEFAULT_APPLICATIONS,
      bookmarks: DEFAULT_BOOKMARKS,
      existingPrompts: [firstMatch.prompt!],
      existingResponses: [],
      existingNotifications: [firstMatch.notification!],
    });

    expect(secondMatch.notification).toBeNull();
    expect(secondMatch.prompt).toBeNull();

    // Untracked recruitment must NOT notify or prompt
    const untrackedMatch = matchEventToStudent({
      userId: "user-demo-1",
      event: { ...trackedEvent, id: "ev-test-2", recruitmentId: "rec-ntpc-et-2026" },
      recruitmentTitle: "NTPC ET 2026",
      recruitmentSlug: "ntpc-executive-trainee-2026",
      applications: DEFAULT_APPLICATIONS,
      bookmarks: DEFAULT_BOOKMARKS,
      existingPrompts: [],
      existingResponses: [],
      existingNotifications: [],
    });
    expect(untrackedMatch.notification).toBeNull();
    expect(untrackedMatch.prompt).toBeNull();
  });

  it("updates personal application status ONLY after student confirmation and preserves audit trail", () => {
    const { question, options } = buildConfirmationQuestion("ADMIT_CARD_RELEASED", "SSC CGL 2026");
    const yesOption = options[0];

    const { auditResponse, updatedApplications } = applyStudentConfirmation({
      prompt: {
        id: "prompt-1",
        userId: "user-demo-1",
        recruitmentId: "rec-ssc-cgl-2026",
        eventId: "ev-test-1",
        eventType: "ADMIT_CARD_RELEASED",
        question,
        options,
        status: "PENDING",
        createdAt: "2026-12-02T01:00:00Z",
      },
      selectedOption: yesOption,
      applications: DEFAULT_APPLICATIONS,
      nowIso: "2026-12-02T01:15:00Z",
    });

    expect(auditResponse.userId).toBe("user-demo-1");
    expect(auditResponse.recruitmentId).toBe("rec-ssc-cgl-2026");
    expect(auditResponse.eventId).toBe("ev-test-1");
    expect(auditResponse.response).toBe("Yes, downloaded.");
    expect(auditResponse.responseTimestamp).toBe("2026-12-02T01:15:00Z");

    const updatedApp = updatedApplications.find((a) => a.recruitmentId === "rec-ssc-cgl-2026")!;
    expect(updatedApp.status).toBe("ADMIT_CARD_RELEASED");
    expect(updatedApp.officialEventStatus).toBe("ADMIT_CARD_RELEASED");
    expect(updatedApp.lastConfirmationAt).toBe("2026-12-02T01:15:00Z");
    expect(updatedApp.pendingConfirmationEventId).toBeNull();
  });
});
