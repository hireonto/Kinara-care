import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Subscription webhook signature verification (Stripe + Razorpay).
 *
 * HMAC checks are implemented with node:crypto so no SDK/keys are needed
 * locally. When the webhook secret env var is absent we run in
 * placeholder mode: the event is recorded but flagged
 * `signatureVerified: false` and must never be trusted for billing.
 *
 * Implemented: HMAC verify, Stripe timestamp tolerance (replay
 * protection, 5 min), multiple v1 signatures during secret rotation,
 * and event-id idempotency in lib/store.ts (unique constraint in
 * prisma/schema.prisma for production).
 * TODO(production): add real secrets via secure entry
 * (STRIPE_WEBHOOK_SECRET, RAZORPAY_WEBHOOK_SECRET — never commit them),
 * map gateway price/plan IDs to Kinara plans, persist invoices.
 */

function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Stripe: header `stripe-signature: t=<ts>,v1=<hmac of "ts.payload">`. */
export const STRIPE_TIMESTAMP_TOLERANCE_SECONDS = 300;

export function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): { verified: boolean; placeholder: boolean; reason?: string } {
  if (!secret) return { verified: false, placeholder: true };
  if (!signatureHeader) return { verified: false, placeholder: false, reason: "missing_header" };
  let timestamp = "";
  const signatures: string[] = [];
  for (const kv of signatureHeader.split(",")) {
    const [k, ...rest] = kv.split("=");
    const key = k.trim();
    const value = rest.join("=").trim();
    if (key === "t") timestamp = value;
    // Multiple v1 values appear during webhook-secret rotation.
    if (key === "v1" && value) signatures.push(value);
  }
  if (!timestamp || signatures.length === 0) {
    return { verified: false, placeholder: false, reason: "malformed_header" };
  }
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > STRIPE_TIMESTAMP_TOLERANCE_SECONDS) {
    return { verified: false, placeholder: false, reason: "timestamp_outside_tolerance" };
  }
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  const verified = signatures.some((sig) => safeEqualHex(expected, sig));
  return { verified, placeholder: false, reason: verified ? undefined : "signature_mismatch" };
}

/** Razorpay: header `x-razorpay-signature: <hmac-sha256 hex of raw body>`. */
export function verifyRazorpaySignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined,
): { verified: boolean; placeholder: boolean } {
  if (!secret) return { verified: false, placeholder: true };
  if (!signatureHeader) return { verified: false, placeholder: false };
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return { verified: safeEqualHex(expected, signatureHeader.trim()), placeholder: false };
}

/** Normalise gateway subscription statuses to Kinara's internal set. */
export function normaliseSubscriptionStatus(raw: string | undefined): string {
  switch ((raw ?? "").toLowerCase()) {
    case "active":
    case "authenticated":
      return "active";
    case "trialing":
    case "created":
      return "trialing";
    case "paused":
    case "halted":
      return "paused";
    case "canceled":
    case "cancelled":
    case "completed":
      return "cancelled";
    case "past_due":
    case "pending":
      return "past_due";
    default:
      return raw ? raw.toLowerCase() : "unknown";
  }
}
