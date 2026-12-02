import { NextRequest, NextResponse } from "next/server";
import { isOfficialGovernmentUrl } from "@/lib/monitoringEngine";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { sourceId?: string; url?: string };
    const url = body.url ?? "";
    const validation = isOfficialGovernmentUrl(url);

    if (!validation.valid) {
      return NextResponse.json(
        {
          status: "FAILED",
          httpStatus: 400,
          errorMessage: validation.reason,
          checkedAt: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const checkedAt = new Date().toISOString();

    try {
      const response = await fetch(url, {
        method: "GET",
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": "ExamProfile-OfficialPublicMonitor/1.0",
          Accept: "text/html,application/rss+xml,application/xml,application/json",
        },
      });

      if (!response.ok) {
        return NextResponse.json({
          status: "FAILED",
          httpStatus: response.status,
          errorMessage: `Official source returned HTTP ${response.status} ${response.statusText}`,
          checkedAt,
        });
      }

      const text = await response.text();
      const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
      const pageTitle = titleMatch ? titleMatch[1].trim().slice(0, 140) : "Official Public Page";

      return NextResponse.json({
        status: "OK",
        httpStatus: response.status,
        pageTitle,
        checkedAt,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Network timeout or unreachable official host";
      return NextResponse.json({
        status: "FAILED",
        httpStatus: null,
        errorMessage: `Monitoring check failed: ${message}`,
        checkedAt,
      });
    }
  } catch {
    return NextResponse.json(
      {
        status: "FAILED",
        httpStatus: 400,
        errorMessage: "Invalid request payload.",
        checkedAt: new Date().toISOString(),
      },
      { status: 400 }
    );
  }
}
