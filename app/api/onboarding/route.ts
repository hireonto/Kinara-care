import { NextResponse } from "next/server";
import { validateOnboarding } from "@/lib/validation";
import { createFamily, getSettings } from "@/lib/store";
import { generateSchedule } from "@/lib/scheduling";

/**
 * POST /api/onboarding — Family Admin adds a parent, starts 7-day trial.
 * Validates server-side, stores via lib/store (JSON file locally,
 * Postgres in production). No payment is taken here; checkout is
 * /api/checkout (Stripe USD / Razorpay INR placeholders).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ message: "JSON body bhejein." }, { status: 400 });
  }

  const result = validateOnboarding(body);
  if (!result.ok) {
    return NextResponse.json(
      { message: "Kuch jaankari theek karni hai.", errors: result.errors },
      { status: 422 },
    );
  }

  const family = await createFamily(result.value);
  const settings = await getSettings(family.id);
  const nextCalls = generateSchedule(
    {
      callTime: family.callTime,
      eveningCallTime: family.eveningCallTime,
      frequency: family.frequency,
      parentTimezone: family.parentTimezone,
    },
    { days: 3, appEnabled: settings.appEnabled },
  ).slice(0, 4);

  return NextResponse.json(
    {
      message: `Dhanyavaad! ${family.parentName} ka 7-day free trial shuru ho gaya hai. Pehli call par AI apne aap ko AI batakar consent legi.`,
      familyId: family.id,
      status: family.status,
      trialEndsAt: family.trialEndsAt,
      planId: family.planId,
      channel: family.channel,
      appEnabled: settings.appEnabled,
      nextCalls,
    },
    { status: 201 },
  );
}
