import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "PymePulse",
    version: "2.0.0",
    runtime: "nextjs-amplify-ssr",
    storage: process.env.AMPLIFY_BACKEND_URL ? "amplify-postgresql" : "local-json",
    amplifyBackendConfigured: Boolean(process.env.AMPLIFY_BACKEND_URL),
    timestamp: new Date().toISOString(),
  });
}
