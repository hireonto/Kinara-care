import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { buildDashboard } from "@/lib/dashboard-data";
import { assertTenantAccess, audit, logger, newRequestId } from "@kinara/shared";

/**
 * GET /api/dashboard?familyId=... — Family Admin dashboard data.
 * Tenant isolation: a signed-in family role may only read its own
 * tenant (familyId); super_admin/ops may read any tenant and that
 * cross-tenant access is audit-logged. Demo-open mode (no session,
 * KINARA_REQUIRE_AUTH unset) keeps the local demo working.
 */
export async function GET(request: Request) {
  const requestId = newRequestId();
  const guard = requireRole(request, ["super_admin", "family_admin", "family_viewer", "ops"]);
  if (guard.response) return guard.response;

  const requested =
    new URL(request.url).searchParams.get("familyId") ??
    guard.session?.user.tenantId ??
    guard.session?.user.familyId ??
    undefined;

  if (guard.session && requested) {
    const access = assertTenantAccess(
      {
        id: guard.session.user.id,
        role: guard.session.user.role,
        tenantId: guard.session.user.tenantId ?? guard.session.user.familyId,
      },
      requested,
    );
    if (!access.ok) {
      logger.warn("tenant.access_denied", { requestId, tenantId: requested, reason: access.reason });
      return NextResponse.json(
        { message: "This family data does not belong to your account.", code: "cross_tenant_forbidden" },
        { status: 403, headers: { "x-request-id": requestId } },
      );
    }
    if (access.crossTenant) {
      audit({
        actorId: guard.session.user.id,
        actorRole: guard.session.user.role,
        action: "tenant.dashboard.read",
        tenantId: requested,
        requestId,
      });
    }
  }

  const data = await buildDashboard(requested);
  return NextResponse.json(
    { ...data, authMode: guard.authMode },
    { headers: { "x-request-id": requestId } },
  );
}
