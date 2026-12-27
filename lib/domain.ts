/**
 * Kinara Care — shared domain types.
 *
 * Roles (see elder-care plan §2):
 * - family_admin: the paying child. Full control — plan, parent add/edit,
 *   app on/off, call time. One parent profile = one family admin.
 * - family_viewer: sibling/relative, read-only reports + alerts.
 * - parent: the elder. Manages nothing — answers the phone call (Basic)
 *   or taps the big Tovia button in the app (Plus/Care).
 * - local_contact: neighbour/relative who only gets emergency alerts.
 * - ops: Kinara team (audit-logged).
 */
export type Role =
  | "super_admin"
  | "family_admin"
  | "family_viewer"
  | "parent"
  | "local_contact"
  | "ops";

export type PlanId = "basic" | "plus" | "care";

/** How the parent connects. `app`/`both` require Plus or Care. */
export type Channel = "call" | "app" | "both";

export type Language = "hi" | "en" | "hi-en" | "pa" | "bn" | "ta" | "te" | "mr" | "es";

export type Frequency = "daily1" | "daily2" | "weekdays";

export type Medicine = { name: string; time?: string; note?: string };

export type EmergencyContact = { name: string; phone: string; relation?: string };

export type OnboardingInput = {
  adminName: string;
  adminEmail: string;
  adminCountry: string;
  adminWhatsapp: string;
  parentName: string;
  relation: "mother" | "father" | "both" | "other";
  parentPhone: string;
  parentCity: string;
  parentAge?: number;
  language: Language;
  healthNotes?: string;
  /** "HH:MM" 24h, in the parent's timezone. */
  callTime: string;
  /** Optional second (evening) call time for Plus/Care. */
  eveningCallTime?: string;
  frequency: Frequency;
  voice: "female" | "male";
  channel: Channel;
  medicines: Medicine[];
  localContact: EmergencyContact;
  doctor?: EmergencyContact;
  planId: PlanId;
  /** Admin declares the parent knows about the service. Required. */
  consentDeclared: boolean;
  parentTimezone?: string;
};

export type FamilyRecord = OnboardingInput & {
  id: string;
  createdAt: string;
  status: "trial" | "active" | "paused" | "cancelled";
  trialEndsAt: string;
  subscription?: {
    gateway: "stripe" | "razorpay";
    status: string;
    externalId?: string;
    updatedAt: string;
  };
};

/** Settings the Family Admin controls from the dashboard. */
export type AdminSettings = {
  familyId: string;
  planId: PlanId;
  /** Mobile app (Tovia) on/off. Forced off on Basic. */
  appEnabled: boolean;
  /** Normal phone-call backup alongside the app. */
  callBackupEnabled: boolean;
  callTime: string;
  eveningCallTime?: string;
  frequency: Frequency;
  updatedAt: string;
};

export type WebhookEventRecord = {
  id: string;
  gateway: "stripe" | "razorpay";
  /** Gateway event id — (gateway, externalEventId) is the idempotency key. */
  externalEventId?: string;
  type: string;
  /** false while no webhook secret is configured (local placeholder mode). */
  signatureVerified: boolean;
  receivedAt: string;
  payloadSummary: string;
};

export type DailyReport = {
  parentName: string;
  dateLabel: string;
  callTimeLabel: string;
  mood: string;
  food: string;
  sleep: string;
  medicinesTaken: string;
  discomfort?: string;
  quote?: string;
  nextCallLabel: string;
};

export type WeeklyReport = {
  parentName: string;
  weekLabel: string;
  callsCompleted: number;
  callsScheduled: number;
  medicineAdherencePct: number;
  moodSummary: string;
  highlights: string[];
  concerns: string[];
};
