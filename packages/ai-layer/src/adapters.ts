import { aiConfig, ProviderNotConfiguredError } from "./config";
import { stageLine } from "./prompts";
import type { AiLanguage, CheckInStage, ParentContext } from "./types";

/**
 * Provider adapters (STT / LLM / TTS) behind small interfaces, so the
 * voice worker never imports a vendor SDK directly.
 *
 * - Mock adapters: deterministic, zero keys — local dev, CI, demos and
 *   the /api/ai/check-in endpoint run on these today.
 * - HTTP adapters: OpenAI-compatible chat endpoint for the LLM (works
 *   for Groq / Gemini-compat / OpenAI by changing LLM_BASE_URL), and
 *   clearly-marked TODO stubs for STT/TTS streaming, which need the
 *   telephony/LiveKit worker to be meaningful. They throw
 *   ProviderNotConfiguredError instead of silently faking audio.
 *
 * Env placeholders (see .env.example): LLM_PROVIDER, LLM_API_KEY,
 * LLM_MODEL, LLM_BASE_URL, STT_PROVIDER, STT_API_KEY, STT_MODEL,
 * TTS_PROVIDER, TTS_API_KEY, TTS_VOICE_ID.
 */

export interface LlmAdapter {
  readonly provider: string;
  /** Next spoken reply for the current stage. Must stay within the
   *  safety rules in prompts.ts (the system prompt carries them). */
  reply(input: {
    systemPrompt: string;
    stage: CheckInStage;
    context: ParentContext;
    history: { role: "assistant" | "parent"; text: string }[];
  }): Promise<{ text: string; usage?: { inputTokens?: number; outputTokens?: number } }>;
}

export interface SttAdapter {
  readonly provider: string;
  transcribe(input: { audio: Uint8Array; language: AiLanguage }): Promise<{ text: string; confidence?: number }>;
}

export interface TtsAdapter {
  readonly provider: string;
  synthesize(input: { text: string; language: AiLanguage }): Promise<{ audio: Uint8Array; contentType: string }>;
}

/* ---------------- Mock adapters (default, no keys) ---------------- */

export const mockLlm: LlmAdapter = {
  provider: "mock",
  async reply({ stage, context }) {
    return { text: stageLine(stage, context) };
  },
};

export const mockStt: SttAdapter = {
  provider: "mock",
  async transcribe() {
    // Deterministic placeholder; real audio needs a configured provider.
    return { text: "", confidence: 0 };
  },
};

export const mockTts: TtsAdapter = {
  provider: "mock",
  async synthesize() {
    return { audio: new Uint8Array(), contentType: "audio/mpeg" };
  },
};

/* ---------------- LLM: OpenAI-compatible HTTP ---------------- */

function httpLlm(): LlmAdapter {
  const cfg = aiConfig();
  return {
    provider: cfg.llm.provider,
    async reply({ systemPrompt, history }) {
      const apiKey = process.env.LLM_API_KEY;
      if (!apiKey) throw new ProviderNotConfiguredError("llm", cfg.llm.provider);
      const base = (process.env.LLM_BASE_URL ?? "https://api.groq.com/openai/v1").replace(/\/$/, "");
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: cfg.llm.model,
          temperature: 0.4,
          max_tokens: 220,
          messages: [
            { role: "system", content: systemPrompt },
            ...history.map((h) => ({
              role: h.role === "assistant" ? "assistant" : "user",
              content: h.text,
            })),
          ],
        }),
      });
      if (!res.ok) throw new Error(`LLM provider error: HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error("LLM provider returned an empty reply");
      return {
        text,
        usage: { inputTokens: data.usage?.prompt_tokens, outputTokens: data.usage?.completion_tokens },
      };
    },
  };
}

/* ---------------- STT / TTS: wired with the voice worker ----------------
 * Streaming STT/TTS only makes sense inside the LiveKit/telephony
 * worker (audio frames, barge-in, latency budget). Until that worker
 * and provider accounts exist these throw a clear error rather than
 * pretending. TODO(voice-worker): Sarvam/Deepgram STT + Sarvam/
 * ElevenLabs TTS streaming implementations behind these interfaces. */

function pendingStt(): SttAdapter {
  const cfg = aiConfig();
  return {
    provider: cfg.stt.provider,
    async transcribe() {
      throw new ProviderNotConfiguredError("stt", cfg.stt.provider);
    },
  };
}

function pendingTts(): TtsAdapter {
  const cfg = aiConfig();
  return {
    provider: cfg.tts.provider,
    async synthesize() {
      throw new ProviderNotConfiguredError("tts", cfg.tts.provider);
    },
  };
}

export function getAdapters(): { llm: LlmAdapter; stt: SttAdapter; tts: TtsAdapter } {
  const cfg = aiConfig();
  return {
    llm: cfg.llm.configured ? httpLlm() : mockLlm,
    stt: cfg.stt.configured ? pendingStt() : mockStt,
    tts: cfg.tts.configured ? pendingTts() : mockTts,
  };
}
