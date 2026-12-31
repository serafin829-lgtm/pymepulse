import { NextRequest, NextResponse } from "next/server";
import { getAuditById, getVisitor, listAuditHistory } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const { owner } = getVisitor(req, false);
  const headers = { "Cache-Control": "private, no-store" };
  try {
    if (id) {
      const report = owner ? await getAuditById(id, owner) : null;
      if (!report) return NextResponse.json({ error: "Audit not found" }, { status: 404, headers });
      return NextResponse.json(report, { headers });
    }
    return NextResponse.json({ history: owner ? await listAuditHistory(owner) : [] }, { headers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not load audit history." }, { status: 503, headers });
  }
}
