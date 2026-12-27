# 🌅 Kinara Care

**Close to home, wherever you are.**

Daily Hindi/English voice check-in calls for parents in India and the US,
medicine reminders, family WhatsApp reports and emergency escalation.
Two options: normal phone call (Basic) or Kinara mobile app with Tovia
voice (Plus/Care). NRI children pay in USD; families in India pay in INR.
Live: https://kinara-care.vercel.app

> Kinara is a caring check-in companion, not a doctor or emergency service.
> The AI always discloses it is an AI, takes parent consent on the first
> call, and parents can stop calls anytime.

## Plans

- **Basic $49 / ₹999** — 1 daily voice check-in on a normal phone, no
  smartphone/app needed, medicine reminders, daily WhatsApp summary,
  missed-call retry + family alert, 2 family viewers.
- **Plus $79 / ₹1,799** — Basic + parent mobile app with Tovia voice
  (big talk button + emergency button), 2 calls/day, weekly report,
  priority escalation, 5 viewers.
- **Care $129 / ₹3,499** — Plus + caregiver visit coordination, monthly
  doctor-ready PDF, dedicated care manager, unlimited viewers.

## Enterprise monorepo structure

```
kinara-care/
├── app/ components/ lib/     # apps/web (logical) — Next.js web app +
│                             #   backend API routes; lives at repo root
│                             #   because Vercel builds from root
│                             #   (see apps/web/README.md migration steps)
│   ├── app/super-admin/      # Super Admin console UI
│   ├── app/api/              # backend API (health, onboarding, dashboard,
│   │                         #   ai/check-in, super-admin/overview,
│   │                         #   checkout, webhooks/stripe|razorpay, …)
│   └── lib/server/           # billing config, super-admin data builder
├── apps/
│   ├── web/README.md         # web app location + move plan
│   ├── mobile/               # Expo parent app (Tovia button, emergency)
│   └── api/                  # backend service skeleton + openapi.yaml
├── packages/
│   ├── ai-layer/             # @kinara/ai-layer — SEPARATE AI layer:
│   │                         #   voice orchestration state machine,
│   │                         #   Hindi/Hinglish/English prompts,
│   │                         #   STT/TTS/LLM adapters (mock w/o keys),
│   │                         #   risk + escalation decisions
│   └── shared/               # @kinara/shared — RBAC, tenant isolation,
│                             #   structured logging, audit, feature flags
├── prisma/schema.prisma      # production Postgres schema (tenant-scoped)
├── Dockerfile                # production web image (non-root, healthcheck)
├── docker-compose.yml        # web + Postgres + Redis (+ voice profile)
├── .github/workflows/ci.yml  # lint + typecheck + build on PR/main
└── .env.example              # every env var, placeholders only
```

## Roles, RBAC & tenant isolation

A **tenant** is one family (paying admin + parent profile). Every
tenant-scoped table carries `tenantId`; API routes check access through
`@kinara/shared` (`assertTenantAccess`, fail-closed) and permissions
through one matrix (`can(role, permission)`).

| Role | Who | Access |
| --- | --- | --- |
| `super_admin` | Shivam (platform owner) | everything, cross-tenant (audit-logged) |
| `ops` | Kinara care team | tenants read, usage, audit, escalations |
| `family_admin` | paying child | own tenant: plan, parent, calls, billing, invites |
| `family_viewer` | sibling/relative | own tenant read-only reports + alerts |
| `parent` | elder | manages nothing; call/app only |
| `local_contact` | neighbour/relative | emergency alerts only, no data access |

Auth today is a demo session placeholder (`lib/auth.ts`);
`KINARA_REQUIRE_AUTH=true` enforces sessions + RBAC. Real Google/email
OTP replaces the demo provider; roles then come from DB membership,
never from the client. `SUPER_ADMIN_EMAILS` grants super-admin on
first real login.

## AI layer (separate)

`packages/ai-layer` owns conversation only — no DB, no billing:
prompts with baked-in safety rules (AI disclosure, first-call consent,
stop anytime, not-a-doctor, emergency escalation, never ask OTP/money),
the check-in orchestrator (greeting → consent → wellbeing → medicine →
food/sleep → mood → closing), pure escalation decisions (emergency:
family ≤2 min, ops ≤10 min, local contact ≤15 min), and STT/TTS/LLM
adapter interfaces. Mock adapters run with zero keys; the LLM adapter
is OpenAI-compatible HTTP (Groq/Gemini/OpenAI via `LLM_*` env).
Try it: `POST /api/ai/check-in` with typed text.

## Backend, billing, observability

- **API**: Next.js routes today (contract in `apps/api/openapi.yaml`);
  `apps/api` is the extraction target for independent scaling.
- **DB**: JSON file store (`lib/store.ts`) for local/pilot;
  `prisma/schema.prisma` is the production Postgres schema (tenants,
  users, memberships, parents, calls/turns, reports, subscriptions,
  invoices, webhook idempotency, audit log, flags, usage, escalations).
- **Billing**: Stripe (USD) + Razorpay (INR/UPI) checkout placeholders
  naming missing env vars; webhooks verify HMAC signatures (Stripe
  with 5-min timestamp tolerance / replay protection), are idempotent
  on gateway event id, audit-logged, and unverified placeholder events
  never change real billing. Payment failure = `past_due` grace, calls
  do not stop immediately.
- **Observability**: structured JSON logs with `requestId`/`tenantId`
  and secret redaction, process counters, append-only audit trail,
  feature flags (`FLAG_<KEY>` env), `GET /api/health` (presence
  booleans only, never secret values).
- **Super Admin console** (`/super-admin`): tenants/families, users &
  roles, plans, usage, billing/AI provider status, feature flags,
  audit logs, webhook events, system status. Mock rows are badged;
  real onboarded families, audit, flags and provider status are live.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3003
npm run check        # lint + typecheck + build
docker compose up --build   # web :3003 + Postgres + Redis
```

## Production runbook

### Deploy (current: Vercel)
1. Merge to `main` → Vercel auto-deploys kinara-care.vercel.app.
2. Verify: `/`, `/pricing`, `/dashboard`, `/super-admin`,
   `GET /api/health` → `status:"ok"`.
3. Env vars only via Vercel env / secret manager (`.env.example` list).
   Never commit real keys; rotate any key that ever touched git/chat.

### Deploy (Docker, when self-hosting)
```bash
docker build -t kinara-care .
docker run -p 3000:3000 --env-file .env.production kinara-care
# or: docker compose up --build   (change dev DB password first)
```

### Database cutover (JSON store → Postgres)
1. Provision Postgres; add `DATABASE_URL` via secret manager.
2. `npm i prisma @prisma/client && npx prisma migrate deploy`
   (schema: `prisma/schema.prisma`).
3. Swap `lib/store.ts` internals for Prisma queries keeping the same
   function signatures; every query filters `tenantId`.
4. Backups: daily automated snapshots + point-in-time recovery;
   test a restore before launch. Recordings go to encrypted object
   storage, never Postgres.

### Billing go-live
1. Stripe: products/prices for Basic/Plus/Care USD → `STRIPE_PRICE_*_USD`;
   webhook endpoint `/api/webhooks/stripe` → `STRIPE_WEBHOOK_SECRET`.
2. Razorpay: subscription plans INR → `RAZORPAY_PLAN_*_INR`; webhook
   `/api/webhooks/razorpay` → `RAZORPAY_WEBHOOK_SECRET`.
3. Set `FLAG_STRIPE_BILLING=true` / `FLAG_RAZORPAY_BILLING=true`,
   run one test subscription each, confirm webhook `verified` in
   super-admin console, then cancel/refund the test.

### Voice go-live
1. Telephony (Exotel/Plivo/Twilio) + LiveKit accounts → env keys.
2. Voice worker streams audio through `@kinara/ai-layer` adapters
   (STT/TTS streaming implementations), Redis/BullMQ scheduling with
   the retry ladder (30 min → 2 h → family alert; 3 missed days →
   ops human + local contact).
3. WhatsApp Business API + template approval → daily/weekly reports.
4. Escalation drill with a test family before any real parent.

### Incidents
- **Site/API down**: check `/api/health`, Vercel/host logs (JSON logs
  carry `requestId`), roll back to previous deployment.
- **Calls not going out**: check feature flag `voice_calls`, telephony
  provider status, Redis queue depth; missed-call ladder + family
  alert is the safety net — verify it fired in audit logs.
- **Emergency escalation**: family admin ≤2 min, ops callback ≤10 min,
  local contact ≤15 min. Kinara is not an emergency service; family
  guidance always includes calling local emergency services.
- **Billing webhook failures**: super-admin → webhook events; replay
  from gateway dashboard (idempotency makes replays safe).
- **Suspected key leak**: rotate at provider, update secret manager,
  redeploy, audit-log review.

### Security checklist
- [ ] Real auth on, `KINARA_REQUIRE_AUTH=true`, demo auth off in prod
- [ ] `SUPER_ADMIN_EMAILS` set; ops accounts least-privilege
- [ ] All secrets in secret manager; none in git/chat/logs
- [ ] DPDP/consent: parent consent recorded, stop = calls stop,
      data deletion process documented
- [ ] DB backups + restore tested; recordings encrypted at rest

## Status: production-ready vs pending external

**Ready in code**: monorepo structure, separate AI layer with prompts/
orchestrator/escalation/adapters, backend API routes, RBAC + tenant
isolation guards, super-admin console, Prisma schema, billing webhook
verification + idempotency, observability/audit/flags, Docker/compose,
CI, env placeholders, this runbook. `npm run check` passes.

**Pending external (accounts/keys/decisions, no code blocker)**:
real auth provider wiring, Postgres provisioning + store cutover,
telephony + LiveKit voice worker, STT/TTS provider keys, WhatsApp
Business API approval, Stripe/Razorpay accounts + checkout session
creation, domain/trademark, Apple/Google store accounts, legal
(entity, DPDP, consent script), Sentry/OTEL accounts.
