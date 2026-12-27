import type { DailyReport, WeeklyReport } from "@/lib/domain";
import { DEMO_FAMILY_ID, getFamily, getSettings } from "@/lib/store";
import { generateSchedule, RETRY_LADDER, emergencyEscalationLadder } from "@/lib/scheduling";
import { dailyWhatsAppReport, weeklyWhatsAppReport } from "@/lib/whatsapp";
import { plans } from "@/lib/plans";

/**
 * Dashboard payload builder — shared by GET /api/dashboard and the
 * /dashboard page so both always show the same shape.
 * Report content is demo data until the voice-call pipeline writes real
 * call summaries; family/settings/schedule come from the store when an
 * onboarding exists.
 */

export const demoDailyReport: DailyReport = {
  parentName: "Kamla Devi",
  dateLabel: "today",
  callTimeLabel: "9:04 AM",
  mood: "Happy and calm 😊",
  food: "Breakfast done",
  sleep: "7 hours, slept well",
  medicinesTaken: "Morning dose taken ✓",
  discomfort: "Mild knee pain",
  quote:
    "I went for my morning walk today and feel very peaceful. I have had breakfast and taken my medication. You take care of yourself too.",
  nextCallLabel: "today at 7:00 PM",
};

export const demoWeeklyReport: WeeklyReport = {
  parentName: "Kamla Devi",
  weekLabel: "this week",
  callsCompleted: 12,
  callsScheduled: 14,
  medicineAdherencePct: 96,
  moodSummary: "mostly happy and calm, tired one day",
  highlights: ["Morning walks every day", "Sleep has improved"],
  concerns: ["Knee pain — ask at the next doctor visit"],
};

export const demoWeek = [
  { day: "Mon", mood: "😊", meds: "✓" },
  { day: "Tue", mood: "😊", meds: "✓" },
  { day: "Wed", mood: "😐", meds: "✓" },
  { day: "Thu", mood: "😊", meds: "✓" },
  { day: "Fri", mood: "😄", meds: "✓" },
  { day: "Sat", mood: "😊", meds: "—" },
  { day: "Sun", mood: "😊", meds: "✓" },
];

export async function buildDashboard(familyId?: string) {
  const family = await getFamily(familyId);
  const effectiveId = family?.id ?? DEMO_FAMILY_ID;
  const settings = await getSettings(effectiveId);
  const plan = plans.find((p) => p.id === settings.planId) ?? plans[1];

  const daily: DailyReport = family
    ? { ...demoDailyReport, parentName: family.parentName }
    : demoDailyReport;
  const weekly: WeeklyReport = family
    ? { ...demoWeeklyReport, parentName: family.parentName }
    : demoWeeklyReport;
  const language = family?.language ?? "en";

  const upcomingCalls = generateSchedule(
    {
      callTime: settings.callTime,
      eveningCallTime: settings.eveningCallTime,
      frequency: settings.frequency,
      parentTimezone: family?.parentTimezone ?? "Asia/Kolkata",
    },
    { days: 7, appEnabled: settings.appEnabled },
  ).slice(0, 6);

  return {
    demo: !family,
    family: family
      ? {
          id: family.id,
          adminName: family.adminName,
          parentName: family.parentName,
          parentCity: family.parentCity,
          language: family.language,
          channel: family.channel,
          status: family.status,
          trialEndsAt: family.trialEndsAt,
          medicines: family.medicines,
          localContactName: family.localContact.name,
        }
      : {
          id: DEMO_FAMILY_ID,
          adminName: "Priya",
          parentName: "Kamla Devi",
          parentCity: "Lucknow",
          language: "en" as const,
          channel: "both" as const,
          status: "trial" as const,
          trialEndsAt: new Date(Date.now() + 3 * 86400000).toISOString(),
          medicines: [
            { name: "Amlodipine", note: "8 AM" },
            { name: "Vitamin D", note: "1 PM" },
            { name: "Metformin", note: "9 PM" },
          ],
          localContactName: "Ramesh Kumar",
        },
    plan: {
      id: plan.id,
      name: plan.name,
      usd: plan.usd,
      inr: plan.inr,
      appIncluded: plan.appIncluded,
    },
    settings,
    daily,
    weekly,
    week: demoWeek,
    upcomingCalls,
    retryLadder: RETRY_LADDER,
    escalationLadder: emergencyEscalationLadder(),
    whatsappPreview: {
      daily: dailyWhatsAppReport(daily, language),
      weekly: weeklyWhatsAppReport(weekly, language),
    },
  };
}

export type DashboardData = Awaited<ReturnType<typeof buildDashboard>>;
