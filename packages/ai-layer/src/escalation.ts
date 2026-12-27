import type { CheckInSignals, EscalationDecision } from "./types";

/**
 * Risk + escalation logic — pure functions, no I/O, unit-testable.
 * The backend/worker executes the returned actions (WhatsApp, calls,
 * ops queue); this module only *decides*. SLAs mirror the product plan:
 * emergency → family admin ≤2 min, ops human callback ≤10 min,
 * local contact ≤15 min. Missed-call ladder lives in lib/scheduling.ts
 * and is re-exported conceptually here via `missedCallDecision`.
 */

const EMERGENCY_KEYWORDS = [
  // Hindi / Hinglish
  "gir gaya", "gir gayi", "saans nahi", "saans phool", "seene mein dard",
  "chest pain", "dil ka dora", "behosh", "khoon", "ambulance", "bachao",
  "madad karo", "uth nahi pa", "chakkar aa",
  // English
  "fell down", "can't breathe", "cannot breathe", "heart attack",
  "unconscious", "bleeding", "help me", "emergency", "call an ambulance",
];

const STOP_KEYWORDS = [
  "band karo", "call band", "call mat karo", "stop calling", "don't call",
  "do not call", "unsubscribe",
];

export function detectEmergencyKeyword(text: string): string | undefined {
  const t = text.toLowerCase();
  return EMERGENCY_KEYWORDS.find((k) => t.includes(k));
}

export function detectStopRequest(text: string): boolean {
  const t = text.toLowerCase();
  return STOP_KEYWORDS.some((k) => t.includes(k));
}

/** Decide what humans must do after a check-in, from extracted signals. */
export function decideEscalation(signals: CheckInSignals): EscalationDecision {
  if (signals.emergencyKeyword) {
    return {
      risk: "emergency",
      actions: ["emergency_ladder", "alert_family_admin", "ops_human_callback", "alert_local_contact"],
      reasons: [`Emergency shabd suna: "${signals.emergencyKeyword}"`],
      slaMinutes: 2,
    };
  }
  const urgent: string[] = [];
  if (signals.painMentioned) urgent.push("Dard/takleef ka zikr hua");
  if (signals.mood === "distressed") urgent.push("Parent bahut pareshan lage");
  if (urgent.length) {
    return {
      risk: "urgent",
      actions: ["alert_family_admin", "ops_human_callback"],
      reasons: urgent,
      slaMinutes: 10,
    };
  }
  const watch: string[] = [];
  if (signals.medicineTaken === false) watch.push("Dawai nahi li");
  if (signals.ateFood === false) watch.push("Khana nahi khaya");
  if (signals.sleptWell === false) watch.push("Neend theek nahi hui");
  if (signals.mood === "low") watch.push("Mann udaas laga");
  if (watch.length) {
    return { risk: "watch", actions: ["note_for_family_report"], reasons: watch };
  }
  return { risk: "none", actions: ["none"], reasons: [] };
}

/** Missed scheduled calls: 30 min retry → 2 h retry → family alert;
 *  3 missed days → ops human + local contact. */
export function missedCallDecision(input: {
  missedAttemptsToday: number;
  consecutiveMissedDays: number;
}): EscalationDecision {
  if (input.consecutiveMissedDays >= 3) {
    return {
      risk: "urgent",
      actions: ["ops_human_callback", "alert_local_contact", "alert_family_admin"],
      reasons: [`${input.consecutiveMissedDays} din lagatar call miss`],
      slaMinutes: 30,
    };
  }
  if (input.missedAttemptsToday >= 3) {
    return {
      risk: "watch",
      actions: ["alert_family_admin"],
      reasons: ["Aaj ki teeno koshishon par call nahi utha"],
      slaMinutes: 60,
    };
  }
  return { risk: "none", actions: ["none"], reasons: ["Retry ladder chal raha hai"] };
}
