import { NextRequest, NextResponse } from "next/server";
import { runSiteAudit } from "@/lib/auditor";
import { getVisitor, saveAuditReport, setVisitorCookie } from "@/lib/storage";

export const runtime = "nodejs";
import { SmbVertical } from "@/lib/types";

const VALID_VERTICALS: SmbVertical[] = [
  "home_services",
  "clinic",
  "hospitality",
  "local_retail",
  "b2b_services",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = typeof body?.url === "string" ? body.url : "";
    const vertical: SmbVertical = VALID_VERTICALS.includes(body?.vertical)
      ? body.vertical
      : "home_services";
    const monthlyVisitors =
      typeof body?.monthlyVisitors === "number" && body.monthlyVisitors > 0
        ? body.monthlyVisitors
        : undefined;
    const avgTicketEur =
      typeof body?.avgTicketEur === "number" && body.avgTicketEur > 0
        ? body.avgTicketEur
        : undefined;

    const report = await runSiteAudit(url, vertical, monthlyVisitors, avgTicketEur);
    const visitor = getVisitor(req, true);
    try {
      await saveAuditReport(report, visitor.owner!);
    } catch (storageError) {
      console.error(storageError);
      const response = NextResponse.json(report, { status: 200 });
      response.headers.set("X-PymePulse-Storage", "not-saved");
      return response;
    }
    const response = NextResponse.json(report, { status: 200, headers: { "Cache-Control": "private, no-store" } });
    setVisitorCookie(req, response, visitor.newToken);
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to run audit.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
