import fs from "fs/promises";
import path from "path";
import { createHash, randomBytes } from "crypto";
import type { NextRequest, NextResponse } from "next/server";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import type { AuditHistoryItem, AuditReport } from "./types";

const DATA_DIR = path.join(process.cwd(), ".pymepulse-data");
const DATA_FILE = path.join(DATA_DIR, "audits.json");
const COOKIE = "pymepulse_visitor";

type LocalRow = { owner: string; report: AuditReport };

// Amplify injects AMPLIFY_BACKEND_URL automatically when the app has a backend.
export function hasAmplifyBackend(): boolean {
  return Boolean(process.env.AMPLIFY_BACKEND_URL);
}

function admin() {
  return createClient(process.env.AMPLIFY_BACKEND_URL!, {
    awsCredentialsProvider: fromNodeProviderChain(),
  });
}

function hash(token: string): string {
  return "visitor:" + createHash("sha256").update(token).digest("hex");
}

export function getVisitor(req: NextRequest, create: boolean): { owner: string | null; newToken?: string } {
  const token = req.cookies.get(COOKIE)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) return { owner: hash(token) };
  if (!create) return { owner: null };
  const fresh = randomBytes(32).toString("hex");
  return { owner: hash(fresh), newToken: fresh };
}

export function setVisitorCookie(req: NextRequest, res: NextResponse, token?: string): void {
  if (!token) return;
  const secure = req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

async function readLocal(): Promise<LocalRow[]> {
  try {
    const parsed = JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
    return Array.isArray(parsed) ? (parsed as LocalRow[]).filter((r) => r && r.owner && r.report) : [];
  } catch {
    return [];
  }
}

let localQueue: Promise<void> = Promise.resolve();

export async function saveAuditReport(report: AuditReport, owner: string): Promise<void> {
  if (hasAmplifyBackend()) {
    const { error } = await admin().from("site_audits").insert({
      id: report.id,
      owner_id: owner,
      url: report.url,
      hostname: report.hostname,
      vertical: report.vertical,
      scan_mode: report.scanMode,
      overall_score: report.scores.overall,
      performance_score: report.scores.performance,
      seo_score: report.scores.seo,
      conversion_score: report.scores.conversion,
      compliance_score: report.scores.compliance,
      ttfb_ms: report.meta.ttfbMs,
      estimated_monthly_leak_eur: report.revenue.estimatedMonthlyLeakEur,
      estimated_monthly_lost_leads: report.revenue.estimatedMonthlyLostLeads,
      report_json: report,
    });
    if (error) throw new Error("Amplify database write failed: " + error.message);
    return;
  }

  const write = localQueue.then(async () => {
    const rows = await readLocal();
    const own = rows.filter((r) => r.owner === owner);
    const others = rows.filter((r) => r.owner !== owner);
    const nextOwn = [{ owner, report }, ...own.filter((r) => r.report.id !== report.id)].slice(0, 30);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify([...nextOwn, ...others].slice(0, 300)), "utf8");
  });
  localQueue = write.catch(() => undefined);
  await write;
}

function toHistory(a: AuditReport): AuditHistoryItem {
  return {
    id: a.id,
    url: a.url,
    hostname: a.hostname,
    vertical: a.vertical,
    overallScore: a.scores.overall,
    estimatedMonthlyLeakEur: a.revenue.estimatedMonthlyLeakEur,
    ttfbMs: a.meta.ttfbMs,
    scanMode: a.scanMode,
    createdAt: a.createdAt,
  };
}

export async function listAuditHistory(owner: string): Promise<AuditHistoryItem[]> {
  if (hasAmplifyBackend()) {
    const { data, error } = await admin()
      .from("site_audits")
      .select("id,url,hostname,vertical,overall_score,estimated_monthly_leak_eur,ttfb_ms,scan_mode,created_at")
      .eq("owner_id", owner)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error("Amplify database read failed: " + error.message);
    return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      url: String(r.url),
      hostname: String(r.hostname),
      vertical: r.vertical as AuditHistoryItem["vertical"],
      overallScore: Number(r.overall_score),
      estimatedMonthlyLeakEur: Number(r.estimated_monthly_leak_eur),
      ttfbMs: Number(r.ttfb_ms),
      scanMode: (r.scan_mode as "live" | "snapshot") || "live",
      createdAt: String(r.created_at),
    }));
  }
  return (await readLocal()).filter((r) => r.owner === owner).slice(0, 20).map((r) => toHistory(r.report));
}

export async function getAuditById(id: string, owner: string): Promise<AuditReport | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  if (hasAmplifyBackend()) {
    const { data, error } = await admin()
      .from("site_audits")
      .select("report_json")
      .eq("id", id)
      .eq("owner_id", owner)
      .maybeSingle();
    if (error) throw new Error("Amplify database read failed: " + error.message);
    return data ? ((data as { report_json: AuditReport }).report_json) : null;
  }
  return (await readLocal()).find((r) => r.owner === owner && r.report.id === id)?.report ?? null;
}
