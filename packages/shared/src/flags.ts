/**
 * Feature flags — env-driven defaults, super-admin console displays
 * them, production moves overrides to the `FeatureFlag` table so they
 * can change without a deploy. Resolution order: explicit override >
 * env `FLAG_<NAME>=true/false` > default below.
 */

export type FeatureFlag = {
  key: string;
  label: string;
  defaultEnabled: boolean;
  description: string;
};

export const FEATURE_FLAGS: FeatureFlag[] = [
  { key: "voice_calls", label: "Voice check-in calls", defaultEnabled: false, description: "Real PSTN/app calls via telephony + LiveKit (provider pending)" },
  { key: "mobile_app", label: "Parent mobile app (Tovia)", defaultEnabled: true, description: "Plus/Care app channel" },
  { key: "whatsapp_reports", label: "WhatsApp family reports", defaultEnabled: false, description: "Needs WhatsApp Business API + template approval" },
  { key: "stripe_billing", label: "Stripe billing (USD)", defaultEnabled: false, description: "Needs Stripe account + keys via secure entry" },
  { key: "razorpay_billing", label: "Razorpay billing (INR/UPI)", defaultEnabled: false, description: "Needs Razorpay account + keys via secure entry" },
  { key: "ai_summary", label: "AI call summaries", defaultEnabled: true, description: "LLM summary when configured, scripted fallback otherwise" },
  { key: "super_admin_console", label: "Super admin console", defaultEnabled: true, description: "/super-admin platform console" },
];

export function isFlagEnabled(key: string): boolean {
  const env = process.env[`FLAG_${key.toUpperCase()}`];
  if (env === "true") return true;
  if (env === "false") return false;
  return FEATURE_FLAGS.find((f) => f.key === key)?.defaultEnabled ?? false;
}

export function flagStates(): (FeatureFlag & { enabled: boolean; source: "env" | "default" })[] {
  return FEATURE_FLAGS.map((f) => ({
    ...f,
    enabled: isFlagEnabled(f.key),
    source: process.env[`FLAG_${f.key.toUpperCase()}`] ? ("env" as const) : ("default" as const),
  }));
}
