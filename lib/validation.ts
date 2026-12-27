import type {
  AdminSettings,
  Channel,
  Frequency,
  Language,
  Medicine,
  OnboardingInput,
  PlanId,
} from "@/lib/domain";
import { plans } from "@/lib/plans";

/** Hand-rolled validation (no schema lib yet — swap for zod when API grows). */

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: Record<string, string> };

const PLAN_IDS = plans.map((p) => p.id) as PlanId[];
const LANGUAGES: Language[] = ["hi", "en", "hi-en", "pa", "bn", "ta", "te", "mr", "es"];
const FREQUENCIES: Frequency[] = ["daily1", "daily2", "weekdays"];
const CHANNELS: Channel[] = ["call", "app", "both"];

export function isPlanId(v: unknown): v is PlanId {
  return typeof v === "string" && (PLAN_IDS as string[]).includes(v);
}

export function isValidTime(v: unknown): v is string {
  return typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

function isEmail(v: unknown): v is string {
  return typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

/** Loose international phone check: optional +, 7–15 digits. */
function isPhone(v: unknown): v is string {
  if (typeof v !== "string") return false;
  const digits = v.replace(/[\s()-]/g, "");
  return /^\+?\d{7,15}$/.test(digits);
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** Parse "Amlodipine 5mg — subah 8 baje" lines (form textarea) into medicines. */
export function parseMedicines(raw: unknown): Medicine[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null)
      .map((m) => ({
        name: str(m.name),
        time: str(m.time) || undefined,
        note: str(m.note) || undefined,
      }))
      .filter((m) => m.name.length > 0)
      .slice(0, 30);
  }
  if (typeof raw === "string") {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 30)
      .map((line) => {
        const [name, ...rest] = line.split(/\s+[—–-]\s+/);
        return { name: name.trim(), note: rest.join(" — ").trim() || undefined };
      });
  }
  return [];
}

export function validateOnboarding(body: unknown): ValidationResult<OnboardingInput> {
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const adminName = str(b.adminName);
  if (adminName.length < 2) errors.adminName = "Aapka naam likhein (Family Admin).";
  if (!isEmail(b.adminEmail)) errors.adminEmail = "Sahi email likhein.";
  if (!isPhone(b.adminWhatsapp)) errors.adminWhatsapp = "WhatsApp number sahi likhein, country code ke saath (e.g. +1 …).";

  const parentName = str(b.parentName);
  if (parentName.length < 2) errors.parentName = "Parent ka naam likhein.";
  if (!isPhone(b.parentPhone)) errors.parentPhone = "Parent ka phone number sahi likhein (e.g. +91 …).";
  if (!str(b.parentCity)) errors.parentCity = "Parent ka sheher likhein.";

  const relation = ["mother", "father", "both", "other"].includes(str(b.relation))
    ? (str(b.relation) as OnboardingInput["relation"])
    : "mother";

  let parentAge: number | undefined;
  if (b.parentAge !== undefined && b.parentAge !== "" && b.parentAge !== null) {
    const age = Number(b.parentAge);
    if (!Number.isInteger(age) || age < 40 || age > 115) {
      errors.parentAge = "Umar 40–115 ke beech likhein.";
    } else {
      parentAge = age;
    }
  }

  const language = LANGUAGES.includes(str(b.language) as Language)
    ? (str(b.language) as Language)
    : "hi";

  if (!isValidTime(b.callTime)) errors.callTime = "Call ka time chunein (HH:MM).";
  const eveningCallTime = str(b.eveningCallTime) || undefined;
  if (eveningCallTime && !isValidTime(eveningCallTime)) {
    errors.eveningCallTime = "Shaam ki call ka time sahi likhein (HH:MM).";
  }

  const frequency = FREQUENCIES.includes(str(b.frequency) as Frequency)
    ? (str(b.frequency) as Frequency)
    : "daily1";
  const voice = str(b.voice) === "male" ? "male" : "female";
  const channel = CHANNELS.includes(str(b.channel) as Channel)
    ? (str(b.channel) as Channel)
    : "call";

  const planId = isPlanId(b.planId) ? b.planId : isPlanId(b.plan) ? b.plan : undefined;
  if (!planId) errors.planId = "Plan chunein: Basic, Plus ya Care.";

  // App (Tovia) is a Plus/Care feature; Basic is normal phone call only.
  if (planId === "basic" && channel !== "call") {
    errors.channel =
      "Basic plan mein sirf normal phone call hai. App ke liye Plus ($79/₹1,799) ya Care ($129/₹3,499) chunein.";
  }

  const local = (typeof b.localContact === "object" && b.localContact !== null
    ? b.localContact
    : {}) as Record<string, unknown>;
  const localName = str(local.name) || str(b.localName);
  const localPhone = str(local.phone) || str(b.localPhone);
  if (localName.length < 2) errors.localName = "Local emergency contact ka naam likhein.";
  if (!isPhone(localPhone)) errors.localPhone = "Local contact ka phone sahi likhein.";

  const consentDeclared = b.consentDeclared === true || b.consentDeclared === "true" || b.consent === true;
  if (!consentDeclared) {
    errors.consentDeclared =
      "Confirm karein ki parent ko service ke baare mein pata hai. Consent bina service shuru nahi hogi.";
  }

  if (Object.keys(errors).length > 0 || !planId) return { ok: false, errors };

  const doctorName = str(b.doctorName);
  const doctorPhone = str(b.doctorPhone);

  return {
    ok: true,
    value: {
      adminName,
      adminEmail: str(b.adminEmail).toLowerCase(),
      adminCountry: str(b.adminCountry) || "OTHER",
      adminWhatsapp: str(b.adminWhatsapp),
      parentName,
      relation,
      parentPhone: str(b.parentPhone),
      parentCity: str(b.parentCity),
      parentAge,
      language,
      healthNotes: str(b.healthNotes) || undefined,
      callTime: b.callTime as string,
      eveningCallTime:
        eveningCallTime ?? (frequency === "daily2" ? "19:00" : undefined),
      frequency,
      voice,
      channel,
      medicines: parseMedicines(b.medicines),
      localContact: { name: localName, phone: localPhone },
      doctor:
        doctorName && isPhone(doctorPhone)
          ? { name: doctorName, phone: doctorPhone }
          : undefined,
      planId,
      consentDeclared,
      parentTimezone: str(b.parentTimezone) || "Asia/Kolkata",
    },
  };
}

export function validateAdminSettings(
  body: unknown,
  familyId: string,
): ValidationResult<AdminSettings> {
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  if (!isPlanId(b.planId)) errors.planId = "Plan chunein: Basic, Plus ya Care.";
  if (!isValidTime(b.callTime)) errors.callTime = "Call ka time sahi likhein (HH:MM).";
  const eveningCallTime = str(b.eveningCallTime) || undefined;
  if (eveningCallTime && !isValidTime(eveningCallTime)) {
    errors.eveningCallTime = "Shaam ki call ka time sahi likhein (HH:MM).";
  }
  const frequency = FREQUENCIES.includes(str(b.frequency) as Frequency)
    ? (str(b.frequency) as Frequency)
    : "daily1";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const planId = b.planId as PlanId;
  // Business rule: app only on Plus/Care. Basic downgrade forces app off,
  // normal call always stays available so the parent is never cut off.
  const appEnabled = planId === "basic" ? false : b.appEnabled === true;
  const callBackupEnabled = planId === "basic" ? true : b.callBackupEnabled !== false;

  return {
    ok: true,
    value: {
      familyId,
      planId,
      appEnabled,
      callBackupEnabled,
      callTime: b.callTime as string,
      eveningCallTime:
        eveningCallTime ?? (frequency === "daily2" ? "19:00" : undefined),
      frequency,
      updatedAt: new Date().toISOString(),
    },
  };
}
