# @kinara/ai-layer — Kinara Care voice AI (separate layer)

Conversation brain, kept apart from the web app and backend API so it can
run inside a voice worker (LiveKit SIP / telephony) without dragging the
whole Next.js app along.

## Contents

- `src/types.ts` — stages, signals, risk, escalation, summary types.
- `src/prompts.ts` — Hindi / Hinglish / English elder check-in prompts.
  Safety rules are baked in: AI disclosure, first-call consent, stop
  anytime, not-a-doctor, emergency → escalate, never ask OTP/money.
- `src/orchestrator.ts` — `CheckInOrchestrator` state machine:
  greeting → consent → wellbeing → medicine → food/sleep → mood →
  closing; emergency/stop jump out at any stage. Provider outage falls
  back to scripted lines so a call never dead-ends.
- `src/escalation.ts` — pure risk decisions + missed-call ladder
  (emergency: family ≤2 min, ops ≤10 min, local contact ≤15 min).
- `src/adapters.ts` — STT/LLM/TTS interfaces. Mock adapters run with
  zero keys (dev/CI/demo). LLM has an OpenAI-compatible HTTP adapter
  (Groq/Gemini-compat/OpenAI via `LLM_BASE_URL`). Streaming STT/TTS
  land with the voice worker and throw a clear not-configured error
  until then — they never fake audio.
- `src/config.ts` — env-placeholder config; `providerStatus()` returns
  presence booleans only, never secret values.

## Env placeholders (`.env.example`, secure entry only)

`LLM_PROVIDER LLM_API_KEY LLM_MODEL LLM_BASE_URL` ·
`STT_PROVIDER STT_API_KEY STT_MODEL` ·
`TTS_PROVIDER TTS_API_KEY TTS_VOICE_ID`

## Try it

`POST /api/ai/check-in` on the web app runs one orchestrator turn with
typed text (mock LLM when no key is set) and returns the reply, stage,
signals and escalation decision.
