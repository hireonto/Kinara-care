/**
 * Role-based access control — one permission matrix for web, API and
 * the super-admin console. Roles (task naming → internal id):
 *   super-admin  → super_admin   Kinara platform owner (Shivam)
 *   ops          → ops           Kinara care/ops team, audit-logged
 *   family-admin → family_admin  paying child, full control of one tenant
 *   viewer       → family_viewer read-only reports + alerts
 *   parent       → parent        elder; manages nothing
 *   local_contact                emergency alerts only
 *
 * A *tenant* is one family (one paying admin + parent profile(s)).
 * Tenant-scoped roles may only touch their own tenant — see tenant.ts.
 */

export type Role =
  | "super_admin"
  | "ops"
  | "family_admin"
  | "family_viewer"
  | "parent"
  | "local_contact";

export type Permission =
  | "tenant:read"
  | "tenant:manage"
  | "parent:manage"
  | "calls:schedule"
  | "reports:read"
  | "billing:manage"
  | "billing:read"
  | "users:invite"
  | "platform:tenants:read"
  | "platform:tenants:manage"
  | "platform:users:manage"
  | "platform:plans:manage"
  | "platform:usage:read"
  | "platform:audit:read"
  | "platform:flags:manage"
  | "ops:escalations:handle";

const MATRIX: Record<Role, Permission[]> = {
  super_admin: [
    "tenant:read", "tenant:manage", "parent:manage", "calls:schedule",
    "reports:read", "billing:manage", "billing:read", "users:invite",
    "platform:tenants:read", "platform:tenants:manage",
    "platform:users:manage", "platform:plans:manage",
    "platform:usage:read", "platform:audit:read", "platform:flags:manage",
    "ops:escalations:handle",
  ],
  ops: [
    "tenant:read", "reports:read", "billing:read",
    "platform:tenants:read", "platform:usage:read", "platform:audit:read",
    "ops:escalations:handle",
  ],
  family_admin: [
    "tenant:read", "tenant:manage", "parent:manage", "calls:schedule",
    "reports:read", "billing:manage", "billing:read", "users:invite",
  ],
  family_viewer: ["tenant:read", "reports:read"],
  parent: ["reports:read"],
  local_contact: [],
};

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[role]?.includes(permission) ?? false;
}

export function permissionsFor(role: Role): Permission[] {
  return [...(MATRIX[role] ?? [])];
}

/** Cross-tenant (platform) access — always audit-logged when used. */
export function isPlatformRole(role: Role): boolean {
  return role === "super_admin" || role === "ops";
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  ops: "Ops / Care team",
  family_admin: "Family Admin (paying child)",
  family_viewer: "Family Viewer",
  parent: "Parent",
  local_contact: "Local emergency contact",
};
