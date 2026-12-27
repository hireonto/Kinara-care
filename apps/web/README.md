# apps/web — Kinara Care web app

The Next.js web app (landing, pricing, onboarding, family dashboard,
super-admin console, and today's backend API routes) currently lives at
the **repository root** (`app/`, `components/`, `lib/`) because the live
Vercel project (`kinara-care.vercel.app`) builds from the root. Moving
it under `apps/web/` without changing the Vercel project's Root
Directory setting would break the live deployment, and the GitHub
snapshot push cannot delete the old root files.

Logical monorepo map today:

```
apps/web      → repo root (this app) — move here after Vercel setting change
apps/mobile   → Expo parent app
apps/api      → backend service skeleton + OpenAPI contract
packages/ai-layer  → voice AI: prompts, orchestrator, adapters, escalation
packages/shared    → RBAC, tenant isolation, logging, audit, flags
prisma/       → production Postgres schema
```

## Migration steps when ready (one sitting, with Shivam)

1. `git mv app components lib public? next.config.ts tsconfig.json
   package.json apps/web/` and fix `@/*` + `@kinara/*` path aliases.
2. Vercel project → Settings → Root Directory = `apps/web`.
3. Redeploy, verify kinara-care.vercel.app + `/api/health`.
4. Only then delete any root leftovers.
