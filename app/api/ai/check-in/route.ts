import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { CheckInOrchestrator, type AiLanguage } from "@kinara/ai-layer";
import { incrementCounter, logger, newRequestId } from "@kinara/shared";

/**
 * POST /api/ai/check-in — one turn of the AI-layer check-in
 * orchestrator with typed text (the voice worker will feed STT
 * transcripts through the same package). Stateless demo: pass
 * `history` (prior parent messages) to continue a conversation, or
 * omit `message` to get the opening greeting + consent line.
 * Mock LLM replies when no LLM_API_KEY is configured.
 */
export async function POST(request: Request) {
  const requestId = newRequestId();
  const guard = requireRole(request, ["super_admin", "family_admin", "family_viewer", "ops"]);
  if (guard.response) return guard.response;

  const body = (await request.json().catch(() => ({}))) as {
    parentName?: string;
    language?: string;
    message?: string;
    history?: string[];
    consentOnFile?: boolean;
    familyAdminName?: string;
    medicines?: { name: string; time?: string }[];
  };
  const language: AiLanguage =
    body.language === "en" || body.language === "hi-en" ? body.language : "hi";

  const orchestrator = new CheckInOrchestrator({
    parentName: body.parentName?.trim() || "your parent",
    language,
    familyAdminName: body.familyAdminName,
    medicines: body.medicines,
    consentOnFile: body.consentOnFile ?? false,
  });

  let result = await orchestrator.start();
  for (const prior of body.history ?? []) {
    if (result.done) break;
    result = await orchestrator.next(String(prior));
  }
  if (body.message && !result.done) {
    result = await orchestrator.next(body.message);
  }

  incrementCounter("ai.checkin.turns");
  logger.info("ai.checkin.turn", {
    requestId, stage: result.stage, done: result.done,
    risk: result.summary?.escalation.risk ?? "none",
  });

  return NextResponse.json(
    {
      reply: result.reply,
      stage: result.stage,
      done: result.done,
      signals: result.signals,
      summary: result.summary ?? null,
      transcript: orchestrator.transcript(),
    },
    { headers: { "x-request-id": requestId } },
  );
}
