import { NextResponse } from "next/server";
import type { Language } from "@/lib/domain";
import { demoDailyReport, demoWeeklyReport } from "@/lib/dashboard-data";
import {
  dailyWhatsAppReport,
  weeklyWhatsAppReport,
  missedCallAlert,
  emergencyAlert,
  medicineReminder,
} from "@/lib/whatsapp";

/**
 * POST /api/whatsapp/preview — generate WhatsApp report text (no sending).
 * Body: { kind: "daily"|"weekly"|"missed"|"emergency"|"medicine",
 *         language: "hi"|"en"|"hi-en", parentName?, detail?, medicine? }
 * Sending needs WhatsApp Business API approval + tokens (TODO).
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    kind?: string;
    language?: string;
    parentName?: string;
    detail?: string;
    medicine?: string;
  };
  const language: Language =
    body.language === "en" || body.language === "hi-en" ? body.language : "hi";
  const parentName = body.parentName?.trim() || demoDailyReport.parentName;

  let text: string;
  switch (body.kind) {
    case "weekly":
      text = weeklyWhatsAppReport({ ...demoWeeklyReport, parentName }, language);
      break;
    case "missed":
      text = missedCallAlert(parentName, language);
      break;
    case "emergency":
      text = emergencyAlert(parentName, body.detail?.trim() || "needs help", language);
      break;
    case "medicine":
      text = medicineReminder(body.medicine?.trim() || "morning medication", language);
      break;
    case "daily":
    default:
      text = dailyWhatsAppReport({ ...demoDailyReport, parentName }, language);
      break;
  }

  return NextResponse.json({
    kind: body.kind ?? "daily",
    language,
    text,
    sending: "placeholder — WhatsApp Business API approval + token pending",
  });
}
