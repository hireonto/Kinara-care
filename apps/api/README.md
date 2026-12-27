# apps/api — Kinara Care backend API service (skeleton)

Today the backend runs as Next.js API routes in the web app (`app/api/*`
at repo root) so the live Vercel deployment keeps working with one
deployable. This folder is the extraction target when call volume or
the voice worker needs an independently-scaled service:

- `src/server.ts` — dependency-free Node HTTP skeleton (health +
  route index) showing the service boundary; not deployed yet.
- `openapi.yaml` — the API contract both implementations share.

## API surface (live today as Next routes)

| Route | Purpose | Access |
| --- | --- | --- |
| `GET /api/health` | status, env-presence booleans, counters | public |
| `POST /api/onboarding` | Family Admin adds parent, 7-day trial | public (validated) |
| `GET /api/dashboard` | family dashboard data | family_admin/viewer/ops |
| `POST /api/admin/settings` | plan/app/call-time controls | family_admin |
| `GET/POST/DELETE /api/auth/session` | session (demo until real auth) | — |
| `GET /api/schedule` | upcoming calls + retry/escalation ladders | family roles |
| `POST /api/whatsapp/preview` | WhatsApp report templates | family roles |
| `POST /api/ai/check-in` | one AI-layer check-in turn (typed demo) | family roles |
| `GET /api/super-admin/overview` | tenants/users/plans/usage/audit/flags | super_admin/ops |
| `POST /api/checkout` | Stripe (USD) / Razorpay (INR) checkout | family_admin |
| `POST /api/webhooks/stripe` | Stripe subscription webhooks | signature |
| `POST /api/webhooks/razorpay` | Razorpay subscription webhooks | signature |

## Production backend rules

- Postgres via `prisma/schema.prisma`; every tenant-scoped query
  filters `tenantId` (`@kinara/shared` tenant guard, fail-closed).
- Auth: real provider (Google + email OTP) replaces the demo session;
  roles from DB membership, never trusted from the client.
- Queues: Redis/BullMQ for call scheduling, retries, WhatsApp sends.
- Webhooks: signature verify + `(gateway, eventId)` idempotency +
  audit log; unverified placeholder events never change billing.
- Observability: structured JSON logs with `requestId`/`tenantId`,
  secret redaction (`@kinara/shared` logger).
