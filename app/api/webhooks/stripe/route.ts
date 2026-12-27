import { NextResponse } from "next/server";
import { verifyStripeSignature, normaliseSubscriptionStatus } from "@/lib/webhooks";
import { applySubscriptionStatus, recordWebhookEvent } from "@/lib/store";
import { audit, incrementCounter, logger, newRequestId } from "@kinara/shared";

/**
 * POST /api/webhooks/stripe — Stripe Billing subscription events (USD).
 * Signature verified with timestamp tolerance when STRIPE_WEBHOOK_SECRET
 * is set; without it, placeholder mode records events as unverified and
 * billing changes only touch the latest demo family (local testing).
 * Idempotent on the Stripe event id: replays are acknowledged, not
 * re-applied. Handled: customer.subscription.*, invoice.payment_failed
 * (past_due — 3-day grace, calls do not stop immediately).
 */
export async function POST(request: Request) {
  const requestId = newRequestId();
  const log = logger.child({ requestId, gateway: "stripe" });
  const rawBody = await request.text();
  const { verified, placeholder, reason } = verifyStripeSignature(
    rawBody,
    request.headers.get("stripe-signature"),
    process.env.STRIPE_WEBHOOK_SECRET,
  );
  if (!placeholder && !verified) {
    log.warn("webhook.signature_rejected", { reason });
    incrementCounter("webhook.stripe.rejected");
    return NextResponse.json(
      { message: "Signature galat hai.", code: reason },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }
  let event: { id?: string; type?: string; data?: { object?: Record<string, unknown> } } = {};
  try { event = JSON.parse(rawBody); } catch {
    return NextResponse.json({ message: "JSON parse nahi hua." }, { status: 400 });
  }
  const type = event.type ?? "unknown";
  const object = event.data?.object ?? {};
  const externalId = typeof object.id === "string" ? object.id : undefined;
  const rawStatus =
    typeof object.status === "string" ? object.status
    : type === "customer.subscription.deleted" ? "canceled"
    : type === "invoice.payment_failed" ? "past_due" : undefined;
  const status = normaliseSubscriptionStatus(rawStatus);
  const recorded = await recordWebhookEvent({
    gateway: "stripe",
    externalEventId: event.id,
    type,
    signatureVerified: verified,
    payloadSummary: `subscription=${externalId ?? "-"} status=${status}`,
  });
  if (recorded.duplicate) {
    log.info("webhook.duplicate_ignored", { eventId: event.id, type });
    return NextResponse.json(
      { received: true, duplicate: true, gateway: "stripe", type },
      { headers: { "x-request-id": requestId } },
    );
  }
  const family = await applySubscriptionStatus("stripe", externalId, status, {
    allowLatestFallback: placeholder,
  });
  incrementCounter("webhook.stripe.processed");
  audit({
    actorId: "stripe", actorRole: "webhook",
    action: `billing.stripe.${type}`, tenantId: family?.id,
    detail: `status=${status} verified=${verified}`, requestId,
  });
  log.info("webhook.processed", { type, status, verified, tenantId: family?.id });
  return NextResponse.json(
    {
      received: true, duplicate: false, gateway: "stripe", type, status,
      signatureVerified: verified, placeholder, familyId: family?.id ?? null,
      note: placeholder
        ? "STRIPE_WEBHOOK_SECRET set nahi hai — placeholder mode, billing ke liye bharosa na karein."
        : undefined,
    },
    { headers: { "x-request-id": requestId } },
  );
}
