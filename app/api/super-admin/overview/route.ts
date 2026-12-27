import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { buildSuperAdminOverview } from "@/lib/server/super-admin-data";
import { audit, logger, newRequestId } from "@kinara/shared";

/**
 * GET /api/super-admin/overview — platform console data (tenants,
 * users, plans, usage, billing/provider status, flags, audit logs).
 * Permission: platform:tenants:read (super_admin + ops). Demo-open
 * until KINARA_REQUIRE_AUTH=true with real auth; a signed-in
 * family role gets 403. Every access is audit-logged.
 */
export async function GET(request: Request) {
  const requestId = newRequestId();
  const guard = requirePermission(request, "platform:tenants:read");
  if (guard.response) return guard.response;

  audit({
    actorId: guard.session?.user.id ?? "demo-open",
    actorRole: guard.session?.user.role ?? "system",
    action: "platform.super_admin.overview.read",
    detail: `authMode=${guard.authMode}`,
    requestId,
  });
  logger.info("super_admin.overview", { requestId, authMode: guard.authMode });

  const data = await buildSuperAdminOverview();
  return NextResponse.json(
    { ...data, authMode: guard.authMode },
    { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } },
  );
}
