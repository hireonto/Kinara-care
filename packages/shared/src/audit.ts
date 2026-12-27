import { logger } from "./logger";
import type { Role } from "./rbac";

/**
 * Audit trail. Every platform/cross-tenant action, billing change,
 * feature-flag change and escalation handling writes one entry.
 * Today entries are structured log lines + a bounded in-memory ring
 * (shown in the super-admin console); production persists the same
 * shape to the `AuditLog` table (prisma/schema.prisma) — append-only,
 * never updated or deleted by application code.
 */

export type AuditEntry = {
  id: string;
  at: string;
  actorId: string;
  actorRole: Role | "system" | "webhook";
  action: string;
  tenantId?: string;
  detail?: string;
  requestId?: string;
};

const MAX_ENTRIES = 500;
const ring: AuditEntry[] = [];
const globalRing = globalThis as typeof globalThis & { __kinaraAudit?: AuditEntry[] };

function store(): AuditEntry[] {
  if (!globalRing.__kinaraAudit) globalRing.__kinaraAudit = ring;
  return globalRing.__kinaraAudit;
}

export function audit(entry: Omit<AuditEntry, "id" | "at">): AuditEntry {
  const full: AuditEntry = {
    ...entry,
    id: `aud_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
  };
  const s = store();
  s.push(full);
  if (s.length > MAX_ENTRIES) s.splice(0, s.length - MAX_ENTRIES);
  logger.info("audit", { ...full });
  return full;
}

export function recentAuditEntries(limit = 50): AuditEntry[] {
  return [...store()].slice(-limit).reverse();
}
