import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { buildDashboard } from "@/lib/dashboard-data";

/**
 * GET /api/dashboard?familyId=... — Family Admin dashboard data:
 * family + plan + admin settings + daily/weekly report + upcoming
 * scheduled calls + retry/escalation ladders + WhatsApp previews.
 * Falls back to demo data until an onboarding is stored.
 */
export async function GET(request: Request) {
  const guard = requireRole(request, ["family_admin", "family_viewer", "ops"]);
  if (guard.response) return guard.response;

  const familyId =
    new URL(request.url).searchParams.get("familyId") ??
    guard.session?.user.familyId ??
    undefined;

  const data = await buildDashboard(familyId);
  return NextResponse.json({ ...data, authMode: guard.authMode });
}
