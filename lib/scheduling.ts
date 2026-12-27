import type { Frequency } from "@/lib/domain";

/**
 * Call scheduling + retry + escalation logic (mock engine).
 *
 * Production: Redis/BullMQ cron jobs, timezone-aware per parent, dialling
 * via LiveKit SIP / telephony provider. This module is the pure decision
 * logic those jobs will call — no I/O, fully unit-testable.
 *
 * Plan rules (§10): missed call → retry in 30 min → retry in 2 hours →
 * family alert. Three straight missed days → ops human call + local
 * contact. Emergency keyword → admin alert within 2 min, ops callback
 * within 10 min, local contact within 15 min.
 */

export type ScheduleConfig = {
  /** "HH:MM" morning call, parent-local time. */
  callTime: string;
  eveningCallTime?: string;
  frequency: Frequency;
  parentTimezone?: string;
};

export type ScheduledCall = {
  /** ISO timestamp (UTC) the call should be placed. */
  at: string;
  /** Parent-local label, e.g. "Mon 09:00". */
  label: string;
  slot: "morning" | "evening";
  channel: "phone" | "app";
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseTime(time: string): { h: number; m: number } {
  const [h, m] = time.split(":").map(Number);
  return { h: h || 0, m: m || 0 };
}

/**
 * Offset (minutes) of `timeZone` from UTC at instant `date`.
 * Uses Intl so no tz database dependency is needed.
 */
export function timezoneOffsetMinutes(timeZone: string, date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const asUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour") % 24,
      get("minute"),
      get("second"),
    );
    return Math.round((asUtc - date.getTime()) / 60000);
  } catch {
    return 0; // Unknown timezone → treat as UTC rather than crash scheduling.
  }
}

/** Next `days` of scheduled calls from `from`, in parent-local wall time. */
export function generateSchedule(
  config: ScheduleConfig,
  options: { from?: Date; days?: number; appEnabled?: boolean } = {},
): ScheduledCall[] {
  const from = options.from ?? new Date();
  const days = options.days ?? 7;
  const tz = config.parentTimezone ?? "Asia/Kolkata";
  const slots: { time: string; slot: "morning" | "evening" }[] = [
    { time: config.callTime, slot: "morning" },
  ];
  if (config.frequency === "daily2") {
    slots.push({ time: config.eveningCallTime ?? "19:00", slot: "evening" });
  }

  const calls: ScheduledCall[] = [];
  const windowEnd = from.getTime() + days * 24 * 60 * 60000;
  // d runs one past `days` so a slot later today + `days` full days are
  // covered; past slots and anything beyond the window are filtered out
  // (no roll-forward, which would duplicate tomorrow's slot).
  for (let d = 0; d <= days; d++) {
    for (const { time, slot } of slots) {
      const { h, m } = parseTime(time);
      // Candidate instant: start from `from`'s UTC date + d days at h:m UTC,
      // then shift by the parent timezone offset so wall time matches.
      const base = new Date(from);
      base.setUTCDate(base.getUTCDate() + d);
      base.setUTCHours(h, m, 0, 0);
      const offset = timezoneOffsetMinutes(tz, base);
      const at = new Date(base.getTime() - offset * 60000);
      if (at.getTime() <= from.getTime() || at.getTime() > windowEnd) continue;
      const localDay = new Date(at.getTime() + offset * 60000).getUTCDay();
      if (config.frequency === "weekdays" && (localDay === 0 || localDay === 6)) {
        continue;
      }
      calls.push({
        at: at.toISOString(),
        label: `${DAY_LABELS[localDay]} ${time}`,
        slot,
        channel: options.appEnabled ? "app" : "phone",
      });
    }
  }
  return calls.sort((a, b) => a.at.localeCompare(b.at));
}

/* ---------------- Retry ladder ---------------- */

export type RetryStep = {
  attempt: number;
  /** Minutes after the previous attempt. */
  delayMinutes: number;
  action: "retry_call" | "alert_family" | "ops_human_call" | "alert_local_contact";
  note: string;
};

/** Missed-call ladder for a single scheduled call. */
export const RETRY_LADDER: RetryStep[] = [
  { attempt: 1, delayMinutes: 30, action: "retry_call", note: "30 minute mein dobara call" },
  { attempt: 2, delayMinutes: 120, action: "retry_call", note: "2 ghante mein teesri koshish" },
  { attempt: 3, delayMinutes: 0, action: "alert_family", note: "Family Admin ko WhatsApp + app alert" },
];

export function nextRetryStep(missedAttempts: number): RetryStep | null {
  return RETRY_LADDER[missedAttempts] ?? null;
}

/** Consecutive missed days escalate beyond the single-call ladder. */
export function missedDaysEscalation(consecutiveMissedDays: number): RetryStep[] {
  if (consecutiveMissedDays >= 3) {
    return [
      { attempt: 0, delayMinutes: 0, action: "ops_human_call", note: "3 din lagatar miss — ops human call karega" },
      { attempt: 0, delayMinutes: 0, action: "alert_local_contact", note: "Local contact ko jaakar check karne ko kahein" },
    ];
  }
  return [];
}

/* ---------------- Emergency escalation ---------------- */

const EMERGENCY_KEYWORDS = [
  // Hindi / Hinglish
  "gir gaya", "gir gayi", "saans", "chest pain", "seene mein dard",
  "dil ka dora", "behosh", "khoon", "ambulance", "madad", "bachao",
  // English
  "fell down", "can't breathe", "cannot breathe", "heart attack",
  "unconscious", "bleeding", "help me", "emergency",
];

export function detectEmergency(transcript: string): { emergency: boolean; matched?: string } {
  const text = transcript.toLowerCase();
  const matched = EMERGENCY_KEYWORDS.find((k) => text.includes(k));
  return matched ? { emergency: true, matched } : { emergency: false };
}

export type EscalationStep = {
  order: number;
  target: "family_admin" | "ops_human" | "local_contact";
  channel: "whatsapp+call" | "phone_call" | "whatsapp";
  /** Target SLA in minutes from detection (plan §10). */
  withinMinutes: number;
  note: string;
};

export function emergencyEscalationLadder(): EscalationStep[] {
  return [
    { order: 1, target: "family_admin", channel: "whatsapp+call", withinMinutes: 2, note: "Admin ko turant alert" },
    { order: 2, target: "ops_human", channel: "phone_call", withinMinutes: 10, note: "Ops human parent ko call-back karega" },
    { order: 3, target: "local_contact", channel: "whatsapp", withinMinutes: 15, note: "Local contact physically check karega" },
  ];
}

/** One-call summary of what happens next — used by dashboard + ops preview. */
export function escalationPlan(input: {
  missedAttempts?: number;
  consecutiveMissedDays?: number;
  transcript?: string;
}): { emergency: boolean; steps: string[] } {
  const steps: string[] = [];
  const emergency = input.transcript ? detectEmergency(input.transcript) : { emergency: false };
  if (emergency.emergency) {
    for (const s of emergencyEscalationLadder()) {
      steps.push(`${s.withinMinutes} min ke andar: ${s.note}`);
    }
    return { emergency: true, steps };
  }
  const retry = nextRetryStep(input.missedAttempts ?? 0);
  if (retry) steps.push(retry.note);
  for (const s of missedDaysEscalation(input.consecutiveMissedDays ?? 0)) {
    steps.push(s.note);
  }
  return { emergency: false, steps };
}
