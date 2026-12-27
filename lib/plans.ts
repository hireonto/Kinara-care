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
    tagline: "Roz ek pyaari si call, roz ka sukoon.",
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
    tagline: "Subah aur shaam — jaise aap wahin ho.",
    channel: "📱 Phone call + Kinara mobile app",
    appIncluded: true,
    highlighted: true,
    features: [
      "Everything in Basic",
      "Kinara mobile app for parent (Android + iOS)",
      "Tovia voice in app: reminder bolegi, parent sawal bhi pooch sakenge",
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
    tagline: "Call, app, report aur insaan — poora saath.",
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
