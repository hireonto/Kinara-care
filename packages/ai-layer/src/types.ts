/**
 * @kinara/ai-layer — shared types.
 *
 * The AI layer is deliberately separate from the web app and the backend
 * API: it owns *conversation* (prompts, orchestration, risk/escalation
 * decisions) and talks to providers only through the adapter interfaces
 * in `adapters.ts`. The backend owns persistence, billing and auth;
 * the voice worker (LiveKit SIP / telephony, pending provider wiring)
 * will import this package and stream audio through it.
 */

export type AiLanguage = "hi" | "en" | "hi-en";

export type CheckInStage =
  | "greeting"
  | "consent"
  | "wellbeing"
  | "medicine"
  | "food_sleep"
  | "mood"
  | "closing"
  | "escalated"
  | "ended";

export type RiskLevel = "none" | "watch" | "urgent" | "emergency";

export type ParentContext = {
  parentName: string;
  language: AiLanguage;
  /** e.g. "beta Priya" — who set up the service, used in the greeting. */
  familyAdminName?: string;
  medicines?: { name: string; time?: string }[];
  healthNotes?: string;
  /** True once consent was taken on a previous call. */
  consentOnFile?: boolean;
  slot?: "morning" | "evening";
};

export type Turn = {
  role: "assistant" | "parent";
  text: string;
  at: string;
  stage: CheckInStage;
};

export type CheckInSignals = {
  mood?: "good" | "okay" | "low" | "distressed";
  painMentioned?: boolean;
  medicineTaken?: boolean | null;
  ateFood?: boolean | null;
  sleptWell?: boolean | null;
  emergencyKeyword?: string;
  askedToStop?: boolean;
};

export type EscalationAction =
  | "none"
  | "note_for_family_report"
  | "alert_family_admin"
  | "ops_human_callback"
  | "alert_local_contact"
  | "emergency_ladder";

export type EscalationDecision = {
  risk: RiskLevel;
  actions: EscalationAction[];
  /** Human-readable reasons, shown in the family report / ops console. */
  reasons: string[];
  /** SLA in minutes for the first human action, when applicable. */
  slaMinutes?: number;
};

export type CheckInSummary = {
  parentName: string;
  language: AiLanguage;
  completedStages: CheckInStage[];
  signals: CheckInSignals;
  escalation: EscalationDecision;
  /** One-line summary for the WhatsApp family report. */
  headline: string;
};
