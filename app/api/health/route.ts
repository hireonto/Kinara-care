import { NextResponse } from "next/server";
import { providerStatus } from "@kinara/ai-layer";
import { counterSnapshot, flagStates } from "@kinara/shared";
import { billingStatus } from "@/lib/server/billing";

/**
 * GET /api/health — liveness + configuration presence.
 * Returns booleans/names only, never secret values. Safe for uptime
 * monitors and the Docker HEALTHCHECK.
 */
export async function GET() {
  return NextResponse.json(
    {
      service: "kinara-care",
      status: "ok",
      version: process.env.npm_package_version ?? "0.1.0",
      time: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      config: {
        database: Boolean(process.env.DATABASE_URL),
        redis: Boolean(process.env.REDIS_URL),
        telephony: Boolean(process.env.TELEPHONY_API_KEY),
        livekit: Boolean(process.env.LIVEKIT_URL),
        whatsapp: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
        authRequired: process.env.KINARA_REQUIRE_AUTH === "true",
      },
      aiProviders: providerStatus(),
      billing: billingStatus(),
      featureFlags: Object.fromEntries(flagStates().map((f) => [f.key, f.enabled])),
      counters: counterSnapshot(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
