import { NextResponse } from "next/server";
import { verifyStripeSignature, normaliseSubscriptionStatus } from "@/lib/webhooks";
import { applySubscriptionStatus, recordWebhookEvent } from "@/lib/store";

/**
 * POST /api/webhooks/stripe — Stripe Billing subscription events (USD).
 * Placeholder: no real keys. With STRIPE_WEBHOOK_SECRET set, the HMAC
 * signature is verified (see lib/webhooks.ts TODOs); without it, events
 * are recorded as unverified for local testing only.
 *
 * Handled types: customer.subscription.created/updated/deleted,
 * invoice.payment_failed (3-day grace — calls do not stop immediately).
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const { verified, placeholder } = verifyStripeSignature(
    rawBody,
    request.headers.get("stripe-signature"),
    process.env.STRIPE_WEBHOOK_SECRET,
  );
  if (!placeholder && !verified) {
    return NextResponse.json({ message: "Signature galat hai." }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } } = {};
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ message: "JSON parse nahi hua." }, { status: 400 });
  }

  const type = event.type ?? "unknown";
  const object = event.data?.object ?? {};
  const externalId = typeof object.id === "string" ? object.id : undefined;
  const rawStatus =
    typeof object.status === "string"
      ? object.status
      : type === "customer.subscription.deleted"
        ? "canceled"
        : type === "invoice.payment_failed"
          ? "past_due"
          : undefined;
  const status = normaliseSubscriptionStatus(rawStatus);

  await recordWebhookEvent({
    gateway: "stripe",
    type,
    signatureVerified: verified,
    payloadSummary: `subscription=${externalId ?? "-"} status=${status}`,
  });
  // Only trust billing state changes from verified events — or, in local
  // placeholder mode, from the latest demo family so the flow is testable.
  const family = await applySubscriptionStatus("stripe", externalId, status, {
    allowLatestFallback: placeholder,
  });

  return NextResponse.json({
    received: true,
    gateway: "stripe",
    type,
    status,
    signatureVerified: verified,
    placeholder,
    familyId: family?.id ?? null,
    note: placeholder
      ? "STRIPE_WEBHOOK_SECRET set nahi hai — placeholder mode, billing ke liye bharosa na karein."
      : undefined,
  });
}
