import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Subscription webhook signature verification (Stripe + Razorpay).
 *
 * HMAC checks are implemented with node:crypto so no SDK/keys are needed
 * locally. When the webhook secret env var is absent we run in
 * placeholder mode: the event is recorded but flagged
 * `signatureVerified: false` and must never be trusted for billing.
 *
 * TODO(production):
 * - Add real secrets via secure entry (STRIPE_WEBHOOK_SECRET,
 *   RAZORPAY_WEBHOOK_SECRET) — never commit them.
 * - Stripe: also enforce timestamp tolerance (replay protection) and
 *   handle event-id idempotency; prefer the official SDK's
 *   `stripe.webhooks.constructEvent` once `stripe` is installed.
 * - Map gateway price/plan IDs to Kinara plans and persist invoices.
 */

function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Stripe: header `stripe-signature: t=<ts>,v1=<hmac of "ts.payload">`. */
export function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined,
): { verified: boolean; placeholder: boolean } {
  if (!secret) return { verified: false, placeholder: true };
  if (!signatureHeader) return { verified: false, placeholder: false };
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, ...rest] = kv.split("=");
      return [k.trim(), rest.join("=").trim()];
    }),
  );
  if (!parts.t || !parts.v1) return { verified: false, placeholder: false };
  // TODO: reject if |now - t| > 5 minutes (replay protection).
  const expected = createHmac("sha256", secret)
    .update(`${parts.t}.${rawBody}`, "utf8")
    .digest("hex");
  return { verified: safeEqualHex(expected, parts.v1), placeholder: false };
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
