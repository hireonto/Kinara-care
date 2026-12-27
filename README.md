# 🌅 Kinara Care

**Close to home, wherever you are.**

Daily Hindi/English voice check-in calls for parents in India and the US,
medicine reminders, family WhatsApp reports and emergency escalation —
Two options: normal phone call (Basic) or Kinara mobile app with Tovia voice (Plus/Care). NRI children pay in USD; families in
India pay in INR.

> Kinara is a caring check-in companion, not a doctor or emergency service.
> The AI always discloses it is an AI, takes parent consent on the first
> call, and parents can stop calls anytime.

## MVP v1 (this repo)

- **Landing page** (`/`) — emotional story for NRI + India + US families,
  how-it-works, trust promises, pricing.
- **Pricing** (`/pricing`) — Basic **$49 / ₹999** (normal phone call, no
  smartphone needed), Plus **$79 / ₹1,799** and Care **$129 / ₹3,499**
  (call + **mobile app with Tovia**: reminder bolegi, parent sawal bhi
  pooch sakenge, emergency button), USD/INR toggle.
- **Mobile app scaffold** (`apps/mobile/`, Expo/React Native) — parent home
  screen with one big Tovia talk button, spoken reminders, red emergency
  button; family/admin view. Runs in Expo Go; store accounts pending.
- **Parent onboarding** (`/onboarding` → `POST /api/onboarding`) — Family
  Admin adds a parent: details, language, call time/frequency, voice,
  medicines, emergency contacts, plan, consent declaration. Server-side
  validation (`lib/validation.ts`); Basic + app combination is rejected
  (app is Plus/Care only). Stored in a local JSON file store
  (`lib/store.ts`, `.data/kinara.json`; Postgres in production) and a
  7-day trial is created.
- **Family dashboard** (`/dashboard`, data from `GET /api/dashboard`) —
  daily check-in report (demo content until real calls), medicine
  adherence, emergency ladder, weekly mood view, upcoming scheduled
  calls, WhatsApp report preview.
- **Admin controls** (dashboard) — paying child changes plan, app
  on/off, normal-call backup, call times, frequency. Persists to
  `localStorage` + `POST /api/admin/settings`; Basic forces app off
  server-side too.
- **Auth placeholder** (`/login`, `lib/auth.ts`,
  `POST/GET/DELETE /api/auth/session`) — session types, roles
  (family_admin / family_viewer / parent / local_contact / ops),
  `requireRole` protected-route pattern on admin/dashboard APIs, demo
  login for local testing. Real Google/email OTP pending
  (`AUTH_*` env placeholders; `KINARA_REQUIRE_AUTH=true` enforces).
- **Call scheduling mock** (`lib/scheduling.ts`, `GET /api/schedule`) —
  timezone-aware schedule generation, missed-call retry ladder
  (30 min → 2 h → family alert; 3 missed days → human + local contact),
  emergency keyword detection + escalation ladder (admin 2 min, ops
  10 min, local contact 15 min). Production: Redis/BullMQ + LiveKit SIP.
- **WhatsApp templates** (`lib/whatsapp.ts`,
  `POST /api/whatsapp/preview`) — daily/weekly reports, missed-call and
  emergency alerts, medicine reminder, in Hindi (Devanagari), Hinglish
  and English. Sending pending WhatsApp Business API approval.
- **Checkout + webhooks placeholders** (`/api/checkout`,
  `/api/webhooks/stripe`, `/api/webhooks/razorpay`) — Stripe USD,
  Razorpay/UPI INR. HMAC signature verification implemented
  (`lib/webhooks.ts`); without secrets, events are recorded as
  unverified placeholder mode. No real keys; see `.env.example`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3003
npm run build
npm run lint
npm run typecheck
```

## Architecture (target)

```
Parent phone ──(PSTN/SIP: Exotel/Plivo/Twilio)── LiveKit SIP ── Voice agent
                                                      (Tovia-based, Hindi-first)
Family web ── API ── Postgres (profiles, calls, health log)
                 └─ Redis queues (call scheduling, retries, alerts)
                 └─ WhatsApp Business API (summaries, reminders, alerts)
Ops console ── same API, role-based access (admin / viewer / caregiver / ops)
Payments ── Stripe Billing (USD) + Razorpay Subscriptions (INR/UPI)
Storage ── S3 (encrypted call recordings), transcripts in Postgres
```

Roles: **Family Admin** (paying child, full control: plan, parent
add/edit, app on/off, call time) · **Parent** (normal call on Basic;
app with big Tovia button on Plus/Care; manages nothing) · **Family viewers** · **Local emergency contact** ·
**Caregiver/doctor partners** (later) · **Ops super-admin**.

## Roadmap

- **Weeks 0–2** — domain/trademark, telephony + WhatsApp provider quotes,
  10 NRI family validation calls, legal (entity, DPDP, consent script).
- **Weeks 3–6** — voice agent persona, scheduling/retry/escalation engine,
  real dashboard + auth, Stripe + Razorpay wiring, ops console basics.
- **Weeks 7–9** — pilot with 10–20 families, escalation drills, call QA.
- **Weeks 10–12** — public launch (NRI communities), first 50 paying
  families target, ops hire #1.
- **Months 4–6** — mobile app store launch (scaffold ready), regional languages, caregiver
  partner pilot, US B2C pilot, YC application with traction.
- **Months 7–12** — US home-care agency B2B, doctor reports, 24×7 ops.

## Keys & secrets

Never commit real keys. Copy `.env.example` to `.env.local` locally and
add production keys only through secure entry / host secret manager:
Stripe, Razorpay, telephony, LiveKit, WhatsApp Business API.

## Status

Local-complete MVP: front-end, onboarding/dashboard/admin APIs with
validation + file store, auth placeholder structure, scheduling/retry/
escalation logic, WhatsApp template generator, Stripe/Razorpay webhook
placeholders. Verified locally: `npm run build`, `npm run lint`,
`npm run typecheck` pass; API smoke tests pass.

Pending external (needs Shivam/accounts/keys): real voice calls
(telephony provider + LiveKit wiring), real auth provider, Postgres,
Stripe/Razorpay accounts + keys via secure entry, WhatsApp Business API
approval + template approval, domain/trademark, Apple/Google store
accounts for the mobile app, legal (entity, DPDP, consent).
