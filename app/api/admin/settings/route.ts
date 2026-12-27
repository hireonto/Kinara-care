import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { DEMO_FAMILY_ID, getSettings, saveSettings } from "@/lib/store";
import { validateAdminSettings } from "@/lib/validation";
import { generateSchedule } from "@/lib/scheduling";

/**
 * Admin controls API — only the Family Admin (paying child) may change
 * plan, app on/off, call backup and call times.
 *
 * GET  /api/admin/settings?familyId=...
 * POST /api/admin/settings   { familyId?, planId, appEnabled,
 *                              callBackupEnabled, callTime,
 *                              eveningCallTime?, frequency }
 * Business rule enforced server-side: Basic ($49/₹999) = normal phone
 * call only, app forced off; Plus ($79/₹1,799) / Care ($129/₹3,499)
 * include the Tovia app.
 */
export async function GET(request: Request) {
  const guard = requireRole(request, ["super_admin", "family_admin", "ops"]);
  if (guard.response) return guard.response;
  const familyId =
    new URL(request.url).searchParams.get("familyId") ??
    guard.session?.user.familyId ??
    DEMO_FAMILY_ID;
  return NextResponse.json({ settings: await getSettings(familyId), authMode: guard.authMode });
}

export async function POST(request: Request) {
  const guard = requireRole(request, ["family_admin"]);
  if (guard.response) return guard.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ message: "Please send a JSON body." }, { status: 400 });

  const familyId =
    (typeof body.familyId === "string" && body.familyId) ||
    guard.session?.user.familyId ||
    DEMO_FAMILY_ID;

  const result = validateAdminSettings(body, familyId);
  if (!result.ok) {
    return NextResponse.json(
      { message: "Please review your settings.", errors: result.errors },
      { status: 422 },
    );
  }

  const settings = await saveSettings(result.value);
  const upcomingCalls = generateSchedule(
    {
      callTime: settings.callTime,
      eveningCallTime: settings.eveningCallTime,
      frequency: settings.frequency,
    },
    { days: 3, appEnabled: settings.appEnabled },
  ).slice(0, 4);

  return NextResponse.json({
    message: settings.appEnabled
      ? "Settings saved — the app (Tovia) is on."
      : "Settings saved — regular phone calls are active.",
    settings,
    upcomingCalls,
    authMode: guard.authMode,
  });
}
