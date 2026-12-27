import { getAdapters, type LlmAdapter } from "./adapters";
import { decideEscalation, detectEmergencyKeyword, detectStopRequest } from "./escalation";
import { stageLine, systemPrompt } from "./prompts";
import type {
  CheckInSignals,
  CheckInStage,
  CheckInSummary,
  ParentContext,
  Turn,
} from "./types";

/**
 * Voice check-in orchestrator — the conversation state machine.
 *
 * greeting → consent (first call only) → wellbeing → medicine →
 * food_sleep → mood → closing. At any stage an emergency keyword jumps
 * to `escalated`, and a stop request ends the call (consent withdrawn —
 * the backend must persist that and cancel future calls).
 *
 * The orchestrator is transport-agnostic: the phone/app worker feeds it
 * parent transcripts (STT output) and speaks `reply` via TTS; the demo
 * API route feeds it typed text. Signal extraction here is deliberately
 * simple keyword logic; with an LLM configured, `summaryPrompt` in
 * prompts.ts produces the structured report instead.
 */

const FLOW: CheckInStage[] = ["wellbeing", "medicine", "food_sleep", "mood", "closing"];

export type OrchestratorReply = {
  reply: string;
  stage: CheckInStage;
  done: boolean;
  signals: CheckInSignals;
  summary?: CheckInSummary;
};

export class CheckInOrchestrator {
  private stage: CheckInStage = "greeting";
  private turns: Turn[] = [];
  private signals: CheckInSignals = {};
  private completed: CheckInStage[] = [];

  constructor(
    private readonly ctx: ParentContext,
    private readonly llm: LlmAdapter = getAdapters().llm,
  ) {}

  private record(role: Turn["role"], text: string) {
    this.turns.push({ role, text, at: new Date().toISOString(), stage: this.stage });
  }

  private async speak(stage: CheckInStage): Promise<string> {
    this.stage = stage;
    let text: string;
    try {
      const out = await this.llm.reply({
        systemPrompt: systemPrompt(this.ctx),
        stage,
        context: this.ctx,
        history: this.turns.map((t) => ({ role: t.role, text: t.text })),
      });
      text = out.text || stageLine(stage, this.ctx);
    } catch {
      // A provider outage must never dead-end a call with an elder:
      // fall back to the deterministic scripted line for this stage.
      text = stageLine(stage, this.ctx);
    }
    this.record("assistant", text);
    if (!this.completed.includes(stage)) this.completed.push(stage);
    return text;
  }

  /** Opening line(s): greeting, plus consent ask on the first call. */
  async start(): Promise<OrchestratorReply> {
    const greeting = await this.speak("greeting");
    if (!this.ctx.consentOnFile) {
      const consent = await this.speak("consent");
      return { reply: `${greeting} ${consent}`, stage: "consent", done: false, signals: this.signals };
    }
    const wellbeing = await this.speak("wellbeing");
    return { reply: `${greeting} ${wellbeing}`, stage: "wellbeing", done: false, signals: this.signals };
  }

  private extractSignals(stage: CheckInStage, text: string) {
    const t = text.toLowerCase();
    const yes = /\b(haan|ha|yes|le li|kha liya|theek|achha|accha|good|fine|okay|ok)\b/.test(t);
    const no = /\b(nahi|nahin|no|not yet|bhool|forgot)\b/.test(t);
    if (stage === "wellbeing") {
      if (/(dard|pain|takleef|bimar|bukhar|fever)/.test(t)) this.signals.painMentioned = true;
      if (/(theek|achha|accha|good|fine|badhiya)/.test(t)) this.signals.mood = "good";
    }
    if (stage === "medicine") this.signals.medicineTaken = no ? false : yes ? true : null;
    if (stage === "food_sleep") {
      this.signals.ateFood = /(khaya|kha liya|ate|had food)/.test(t) ? true : no ? false : null;
      this.signals.sleptWell = /(neend.*(theek|achhi|accha)|slept well)/.test(t)
        ? true
        : /(neend nahi|didn'?t sleep|sleep.*bad)/.test(t)
          ? false
          : null;
    }
    if (stage === "mood") {
      if (/(udaas|sad|akela|lonely|mann nahi)/.test(t)) this.signals.mood = "low";
      else if (/(pareshan|ghabra|scared|worried|rona)/.test(t)) this.signals.mood = "distressed";
      else if (yes) this.signals.mood = this.signals.mood ?? "okay";
    }
  }

  /** Feed one parent utterance (STT transcript or typed demo text). */
  async next(parentText: string): Promise<OrchestratorReply> {
    const text = parentText.trim();
    this.record("parent", text);

    if (detectStopRequest(text)) {
      this.signals.askedToStop = true;
      const reply = await this.speak("closing");
      return { reply, stage: "ended", done: true, signals: this.signals, summary: this.summary() };
    }

    const emergency = detectEmergencyKeyword(text);
    if (emergency) {
      this.signals.emergencyKeyword = emergency;
      this.signals.mood = "distressed";
      const reply = await this.speak("escalated");
      return { reply, stage: "escalated", done: true, signals: this.signals, summary: this.summary() };
    }

    this.extractSignals(this.stage, text);

    if (this.stage === "consent") {
      // Anything that is not a clear refusal (handled above as stop)
      // moves to the check-in; the backend records consent + timestamp.
      const reply = await this.speak("wellbeing");
      return { reply, stage: "wellbeing", done: false, signals: this.signals };
    }

    const idx = FLOW.indexOf(this.stage);
    const nextStage = FLOW[idx + 1] ?? "closing";
    const reply = await this.speak(nextStage);
    const done = nextStage === "closing";
    return {
      reply,
      stage: done ? "ended" : nextStage,
      done,
      signals: this.signals,
      summary: done ? this.summary() : undefined,
    };
  }

  summary(): CheckInSummary {
    const escalation = decideEscalation(this.signals);
    const headline =
      escalation.risk === "emergency"
        ? `🚨 ${this.ctx.parentName} ji ki call par emergency sanket mila — family aur care team ko alert bheja gaya.`
        : escalation.risk === "urgent"
          ? `⚠️ ${this.ctx.parentName} ji ne takleef batayi — family ko alert aur ops callback set hai.`
          : escalation.risk === "watch"
            ? `${this.ctx.parentName} ji se baat hui. Dhyan dein: ${escalation.reasons.join(", ")}.`
            : `✅ ${this.ctx.parentName} ji theek hain, aaj ki check-in call poori hui.`;
    return {
      parentName: this.ctx.parentName,
      language: this.ctx.language,
      completedStages: [...this.completed],
      signals: { ...this.signals },
      escalation,
      headline,
    };
  }

  transcript(): Turn[] {
    return [...this.turns];
  }
}
