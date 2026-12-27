# @kinara/shared — enterprise primitives

- `src/rbac.ts` — roles (super_admin, ops, family_admin, family_viewer,
  parent, local_contact) and the single permission matrix.
- `src/tenant.ts` — tenant isolation decision point; fail-closed,
  platform roles cross-tenant only with audit logging.
- `src/logger.ts` — structured JSON logs, secret redaction, request
  ids, process-local counters for `/api/health`.
- `src/audit.ts` — append-only audit entries (log + in-memory ring
  today, `AuditLog` table in production).
- `src/flags.ts` — feature flags, env-overridable (`FLAG_<KEY>`),
  shown in the super-admin console.
