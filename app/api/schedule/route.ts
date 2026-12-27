import { NextResponse } from "next/server";
import { isValidTime } from "@/lib/validation";
import type { Frequency } from "@/lib/domain";
import {
  generateSchedule,
  escalationPlan,
  RETRY_LADDER,
  emergencyEscalationLadder,
} from "@/lib/scheduling";

/**
 * GET /api/schedule?callTime=09:00&eveningCallTime=19:00
 *     &frequency=daily2&timezone=Asia/Kolkata&appEnabled=true&days=7
 * Mock scheduling engine preview: upcoming calls + retry ladder +
 * escalation ladder. Production runs these as Redis/BullMQ jobs.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const callTime = params.get("callTime") ?? "09:00";
  if (!isValidTime(callTime)) {
    return NextResponse.json({ message: "callTime HH:MM mein likhein." }, { status: 422 });
  }
  const eveningCallTime = params.get("eveningCallTime") ?? undefined;
  if (eveningCallTime && !isValidTime(eveningCallTime)) {
    return NextResponse.json({ message: "eveningCallTime HH:MM mein likhein." }, { status: 422 });
  }
  const frequency: Frequency =
    params.get("frequency") === "daily2" || params.get("frequency") === "weekdays"
      ? (params.get("frequency") as Frequency)
      : "daily1";
  const days = Math.min(14, Math.max(1, Number(params.get("days") ?? 7) || 7));

  const upcomingCalls = generateSchedule(
    {
      callTime,
      eveningCallTime,
      frequency,
      parentTimezone: params.get("timezone") ?? "Asia/Kolkata",
    },
    { days, appEnabled: params.get("appEnabled") === "true" },
  );

  return NextResponse.json({
    upcomingCalls,
    retryLadder: RETRY_LADDER,
    escalationLadder: emergencyEscalationLadder(),
    exampleMissedPlan: escalationPlan({ missedAttempts: 0, consecutiveMissedDays: 3 }),
    engine: "mock — production: Redis/BullMQ + LiveKit SIP dialling",
  });
}
