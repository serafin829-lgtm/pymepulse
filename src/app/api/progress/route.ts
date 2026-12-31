import { NextRequest, NextResponse } from "next/server";
import { getActionProgress, getVisitor, saveActionProgress } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTION_ID = /^act-[a-z0-9-]{1,60}$/;
const headers = { "Cache-Control": "private, no-store" };

export async function GET(req: NextRequest) {
  const auditId = req.nextUrl.searchParams.get("auditId") ?? "";
  if (!UUID.test(auditId)) return NextResponse.json({ error: "Invalid audit id" }, { status: 400, headers });
  const { owner } = getVisitor(req, false);
  if (!owner) return NextResponse.json({ completed: [] }, { headers });
  try {
    const completed = await getActionProgress(auditId, owner);
    if (completed === null) return NextResponse.json({ error: "Audit not found" }, { status: 404, headers });
    return NextResponse.json({ completed }, { headers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not load progress." }, { status: 503, headers });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const auditId = typeof body?.auditId === "string" ? body.auditId : "";
    if (!UUID.test(auditId)) return NextResponse.json({ error: "Invalid audit id" }, { status: 400, headers });
    const raw: unknown[] = Array.isArray(body?.completed) ? body.completed : [];
    const completed = [...new Set(raw.filter((x): x is string => typeof x === "string" && ACTION_ID.test(x)))].slice(0, 40);
    const { owner } = getVisitor(req, false);
    if (!owner) return NextResponse.json({ error: "Audit not found" }, { status: 404, headers });
    const stored = await saveActionProgress(auditId, owner, completed);
    if (!stored) return NextResponse.json({ error: "Audit not found" }, { status: 404, headers });
    return NextResponse.json({ completed, stored }, { headers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not save progress." }, { status: 400, headers });
  }
}
