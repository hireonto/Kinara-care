export type Plan = {
  id: "basic" | "plus" | "care";
  name: string;
  usd: number;
  inr: number;
  tagline: string;
  channel: string;
  appIncluded: boolean;
  features: string[];
  highlighted?: boolean;
};

export const plans: Plan[] = [
  {
    id: "basic",
    name: "Kinara Basic",
    usd: 49,
    inr: 999,
    tagline: "One warm call a day, peace of mind every day.",
    channel: "📞 Normal phone call",
    appIncluded: false,
    features: [
      "1 daily voice check-in call on normal phone (Hindi / English)",
      "No smartphone or app needed for parent",
      "Medicine reminders on call + WhatsApp",
      "Daily WhatsApp summary for family",
      "Missed-call retry + family alert",
      "2 family viewers included",
    ],
  },
  {
    id: "plus",
    name: "Kinara Plus",
    usd: 79,
    inr: 1799,
    tagline: "Morning and evening — almost like being there.",
    channel: "📱 Phone call + Kinara mobile app",
    appIncluded: true,
    highlighted: true,
    features: [
      "Everything in Basic",
      "Kinara mobile app for parent (Android + iOS)",
      "Tovia voice in the app: spoken reminders, and your parent can ask questions back",
      "One big talk button + emergency button in app",
      "2 check-in calls a day (morning + evening)",
      "Weekly health & mood report + trends dashboard",
      "Priority emergency escalation",
      "5 family viewers included",
    ],
  },
  {
    id: "care",
    name: "Kinara Care",
    usd: 129,
    inr: 3499,
    tagline: "Calls, app, reports, and real people — complete support.",
    channel: "📱 Phone call + Kinara mobile app",
    appIncluded: true,
    features: [
      "Everything in Plus, including mobile app + Tovia",
      "Caregiver visit coordination",
      "Monthly doctor-ready PDF report",
      "Dedicated care manager",
      "Unlimited family viewers",
    ],
  },
];
