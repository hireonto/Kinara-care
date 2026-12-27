/**
 * AI provider configuration — env placeholders only, never real keys in
 * code or git. Keys are added via secure entry / host secret manager.
 *
 *   LLM_PROVIDER=groq|gemini|openai|mock        LLM_API_KEY= LLM_MODEL=
 *   STT_PROVIDER=sarvam|deepgram|whisper|mock   STT_API_KEY= STT_MODEL=
 *   TTS_PROVIDER=sarvam|elevenlabs|mock         TTS_API_KEY= TTS_VOICE_ID=
 *
 * With no keys set every provider resolves to the deterministic mock
 * adapter, so local dev, CI and the demo check-in endpoint work with
 * zero external accounts. `providerStatus()` reports *presence* only —
 * it must never return or log a secret value.
 */

export type ProviderKind = "llm" | "stt" | "tts";

export type AiConfig = {
  llm: { provider: string; model: string; configured: boolean };
  stt: { provider: string; model: string; configured: boolean };
  tts: { provider: string; voiceId: string; configured: boolean };
};

function pick(name: string, fallback: string): string {
  const v = process.env[name]?.trim();
  return v ? v : fallback;
}

export function aiConfig(): AiConfig {
  const llmKey = Boolean(process.env.LLM_API_KEY);
  const sttKey = Boolean(process.env.STT_API_KEY);
  const ttsKey = Boolean(process.env.TTS_API_KEY);
  return {
    llm: {
      provider: llmKey ? pick("LLM_PROVIDER", "groq") : "mock",
      model: pick("LLM_MODEL", "llama-3.3-70b-versatile"),
      configured: llmKey,
    },
    stt: {
      provider: sttKey ? pick("STT_PROVIDER", "sarvam") : "mock",
      model: pick("STT_MODEL", "saarika:v2"),
      configured: sttKey,
    },
    tts: {
      provider: ttsKey ? pick("TTS_PROVIDER", "sarvam") : "mock",
      voiceId: pick("TTS_VOICE_ID", "kinara-female-hi"),
      configured: ttsKey,
    },
  };
}

/** Safe for /api/health and the super-admin console: booleans, no values. */
export function providerStatus(): Record<ProviderKind, { provider: string; configured: boolean }> {
  const c = aiConfig();
  return {
    llm: { provider: c.llm.provider, configured: c.llm.configured },
    stt: { provider: c.stt.provider, configured: c.stt.configured },
    tts: { provider: c.tts.provider, configured: c.tts.configured },
  };
}

export class ProviderNotConfiguredError extends Error {
  constructor(kind: ProviderKind, provider: string) {
    super(
      `${kind.toUpperCase()} provider "${provider}" is selected but its API key env var is not set. ` +
        `Add it via secure entry (see .env.example) — never commit a real key.`,
    );
    this.name = "ProviderNotConfiguredError";
  }
}
