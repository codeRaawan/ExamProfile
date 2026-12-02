// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockRequireAdmin = vi.fn();

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    requireAdmin: () => mockRequireAdmin(),
  };
});

import { POST } from "@/app/api/monitoring/check/route";
import { AuthError } from "@/lib/auth";

describe("P0 Security: POST /api/monitoring/check authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockRequireAdmin.mockRejectedValueOnce(new AuthError("UNAUTHENTICATED", "Authentication required."));
    const req = new NextRequest("http://localhost:3000/api/monitoring/check", {
      method: "POST",
      body: JSON.stringify({ url: "https://ssc.gov.in" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("rejects non-admin candidate requests with 403", async () => {
    mockRequireAdmin.mockRejectedValueOnce(new AuthError("FORBIDDEN", "Admin privileges required."));
    const req = new NextRequest("http://localhost:3000/api/monitoring/check", {
      method: "POST",
      body: JSON.stringify({ url: "https://ssc.gov.in" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("allows authorized admin requests and still enforces official URL validation", async () => {
    mockRequireAdmin.mockResolvedValueOnce({ id: "admin-1", role: "SUPER_ADMIN" });
    const req = new NextRequest("http://localhost:3000/api/monitoring/check", {
      method: "POST",
      body: JSON.stringify({ url: "https://unofficial-blog.example.com" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe("FAILED");
  });
});
