import { NextResponse } from "next/server";
import { verifyRazorpaySignature, normaliseSubscriptionStatus } from "@/lib/webhooks";
import { applySubscriptionStatus, recordWebhookEvent } from "@/lib/store";
import { audit, incrementCounter, logger, newRequestId } from "@kinara/shared";

/**
 * POST /api/webhooks/razorpay — Razorpay Subscriptions events (INR/UPI).
 * HMAC verified when RAZORPAY_WEBHOOK_SECRET is set; placeholder mode
 * otherwise (unverified, demo family only). Idempotent on the
 * `x-razorpay-event-id` header. Handled: subscription.activated/
 * charged/pending/halted/cancelled/completed, payment.failed (grace).
 */
export async function POST(request: Request) {
  const requestId = newRequestId();
  const log = logger.child({ requestId, gateway: "razorpay" });
  const rawBody = await request.text();
  const { verified, placeholder } = verifyRazorpaySignature(
    rawBody,
    request.headers.get("x-razorpay-signature"),
    process.env.RAZORPAY_WEBHOOK_SECRET,
  );
  if (!placeholder && !verified) {
    log.warn("webhook.signature_rejected");
    incrementCounter("webhook.razorpay.rejected");
    return NextResponse.json(
      { message: "Signature galat hai." },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }
  let event: { event?: string; payload?: { subscription?: { entity?: Record<string, unknown> } } } = {};
  try { event = JSON.parse(rawBody); } catch {
    return NextResponse.json({ message: "JSON parse nahi hua." }, { status: 400 });
  }
  const type = event.event ?? "unknown";
  const entity = event.payload?.subscription?.entity ?? {};
  const externalId = typeof entity.id === "string" ? entity.id : undefined;
  const rawStatus =
    typeof entity.status === "string" ? entity.status : type.replace("subscription.", "");
  const status = normaliseSubscriptionStatus(type === "payment.failed" ? "past_due" : rawStatus);
  const recorded = await recordWebhookEvent({
    gateway: "razorpay",
    externalEventId: request.headers.get("x-razorpay-event-id") ?? undefined,
    type,
    signatureVerified: verified,
    payloadSummary: `subscription=${externalId ?? "-"} status=${status}`,
  });
  if (recorded.duplicate) {
    log.info("webhook.duplicate_ignored", { type });
    return NextResponse.json(
      { received: true, duplicate: true, gateway: "razorpay", type },
      { headers: { "x-request-id": requestId } },
    );
  }
  const family = await applySubscriptionStatus("razorpay", externalId, status, {
    allowLatestFallback: placeholder,
  });
  incrementCounter("webhook.razorpay.processed");
  audit({
    actorId: "razorpay", actorRole: "webhook",
    action: `billing.razorpay.${type}`, tenantId: family?.id,
    detail: `status=${status} verified=${verified}`, requestId,
  });
  log.info("webhook.processed", { type, status, verified, tenantId: family?.id });
  return NextResponse.json(
    {
      received: true, duplicate: false, gateway: "razorpay", type, status,
      signatureVerified: verified, placeholder, familyId: family?.id ?? null,
      note: placeholder
        ? "RAZORPAY_WEBHOOK_SECRET set nahi hai — placeholder mode, billing ke liye bharosa na karein."
        : undefined,
    },
    { headers: { "x-request-id": requestId } },
  );
}
