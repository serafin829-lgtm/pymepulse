import { NextRequest, NextResponse } from "next/server";
import { compareWithCompetitor } from "@/lib/auditor";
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
    const primaryUrl = typeof body?.primaryUrl === "string" ? body.primaryUrl : "";
    const competitorUrl = typeof body?.competitorUrl === "string" ? body.competitorUrl : "";
    const vertical: SmbVertical = VALID_VERTICALS.includes(body?.vertical)
      ? body.vertical
      : "home_services";

    const diff = await compareWithCompetitor(primaryUrl, competitorUrl, vertical);
    return NextResponse.json(diff, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Comparison failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
