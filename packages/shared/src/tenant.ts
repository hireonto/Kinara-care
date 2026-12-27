import { isPlatformRole, type Role } from "./rbac";

/**
 * Tenant isolation. Every tenant-scoped row carries `tenantId`
 * (see prisma/schema.prisma) and every query must be filtered by it.
 * This module is the single decision point API routes call before
 * touching tenant data:
 *
 *   const access = assertTenantAccess(session.user, requestedTenantId);
 *   if (!access.ok) return 403;
 *   // platform roles pass, but the caller MUST audit-log cross-tenant use
 *
 * Rules:
 * - super_admin / ops: any tenant (audit-logged by caller).
 * - family_admin / family_viewer / parent: only their own tenantId.
 * - local_contact: no API data access (alerts only).
 * - Missing tenant on either side: deny (fail closed).
 */

export type TenantPrincipal = {
  id: string;
  role: Role;
  /** The family/tenant this user belongs to; absent for platform roles. */
  tenantId?: string;
};

export type TenantAccess =
  | { ok: true; crossTenant: boolean }
  | { ok: false; reason: string };

export function assertTenantAccess(
  principal: TenantPrincipal | null | undefined,
  requestedTenantId: string | null | undefined,
): TenantAccess {
  if (!principal) return { ok: false, reason: "unauthenticated" };
  if (!requestedTenantId) return { ok: false, reason: "tenant_required" };
  if (isPlatformRole(principal.role)) {
    return { ok: true, crossTenant: principal.tenantId !== requestedTenantId };
  }
  if (principal.role === "local_contact") {
    return { ok: false, reason: "local_contact_has_no_data_access" };
  }
  if (!principal.tenantId) return { ok: false, reason: "principal_has_no_tenant" };
  if (principal.tenantId !== requestedTenantId) {
    return { ok: false, reason: "cross_tenant_forbidden" };
  }
  return { ok: true, crossTenant: false };
}

/** Prisma-style where-clause fragment enforcing isolation in queries.
 *  Platform roles still get an explicit tenant filter per request so a
 *  forgotten filter can never leak every family's data at once. */
export function tenantWhere(requestedTenantId: string): { tenantId: string } {
  if (!requestedTenantId) throw new Error("tenantWhere: tenantId is required (fail closed)");
  return { tenantId: requestedTenantId };
}
