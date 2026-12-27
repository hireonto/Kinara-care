import { NextResponse } from "next/server";
import { verifyRazorpaySignature, normaliseSubscriptionStatus } from "@/lib/webhooks";
import { applySubscriptionStatus, recordWebhookEvent } from "@/lib/store";

/**
 * POST /api/webhooks/razorpay — Razorpay Subscriptions events (INR/UPI).
 * Placeholder: no real keys. With RAZORPAY_WEBHOOK_SECRET set, the HMAC
 * signature is verified (see lib/webhooks.ts TODOs); without it, events
 * are recorded as unverified for local testing only.
 *
 * Handled types: subscription.activated/charged/pending/halted/
 * cancelled/completed, payment.failed (3-day grace).
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const { verified, placeholder } = verifyRazorpaySignature(
    rawBody,
    request.headers.get("x-razorpay-signature"),
    process.env.RAZORPAY_WEBHOOK_SECRET,
  );
  if (!placeholder && !verified) {
    return NextResponse.json({ message: "Signature galat hai." }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: { subscription?: { entity?: Record<string, unknown> } };
  } = {};
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ message: "JSON parse nahi hua." }, { status: 400 });
  }

  const type = event.event ?? "unknown";
  const entity = event.payload?.subscription?.entity ?? {};
  const externalId = typeof entity.id === "string" ? entity.id : undefined;
  const rawStatus =
    typeof entity.status === "string"
      ? entity.status
      : type.replace("subscription.", "");
  const status = normaliseSubscriptionStatus(
    type === "payment.failed" ? "past_due" : rawStatus,
  );

  await recordWebhookEvent({
    gateway: "razorpay",
    type,
    signatureVerified: verified,
    payloadSummary: `subscription=${externalId ?? "-"} status=${status}`,
  });
  const family = await applySubscriptionStatus("razorpay", externalId, status, {
    allowLatestFallback: placeholder,
  });

  return NextResponse.json({
    received: true,
    gateway: "razorpay",
    type,
    status,
    signatureVerified: verified,
    placeholder,
    familyId: family?.id ?? null,
    note: placeholder
      ? "RAZORPAY_WEBHOOK_SECRET set nahi hai — placeholder mode, billing ke liye bharosa na karein."
      : undefined,
  });
}
