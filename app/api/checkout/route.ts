import { NextResponse } from "next/server";
import { plans } from "@/lib/plans";
import { gatewayFor, missingEnv } from "@/lib/server/billing";
import { incrementCounter, logger, newRequestId } from "@kinara/shared";

/**
 * POST /api/checkout — subscription checkout.
 * USD → Stripe Checkout, INR → Razorpay Subscriptions/UPI.
 * No real keys are committed; until the gateway env vars are added via
 * secure entry this returns placeholder status naming exactly which
 * env vars are missing (names only, never values). When configured,
 * create the gateway session here with an idempotency key per
 * (tenant, plan) and return { url } — TODO pending gateway accounts.
 */
export async function POST(request: Request) {
  const requestId = newRequestId();
  const body = (await request.json().catch(() => ({}))) as {
    planId?: string;
    currency?: string;
    familyId?: string;
  };
  const plan = plans.find((p) => p.id === body.planId);
  if (!plan) {
    return NextResponse.json({ message: "Plan nahi mila." }, { status: 400 });
  }

  const currency = body.currency === "inr" ? "inr" : "usd";
  const gateway = gatewayFor(currency);
  const missing = missingEnv(gateway, plan.id);
  incrementCounter(`checkout.${gateway}.requested`);
  logger.info("checkout.requested", {
    requestId, gateway, plan: plan.id, currency, configured: missing.length === 0,
  });

  if (missing.length > 0) {
    return NextResponse.json(
      {
        message:
          currency === "usd"
            ? `${plan.name} ($${plan.usd}/month) — Stripe checkout setup ho raha hai. Tab tak 7-day free trial shuru karein, card nahi chahiye.`
            : `${plan.name} (₹${plan.inr}/month) — Razorpay/UPI checkout setup ho raha hai. Tab tak 7-day free trial shuru karein, card nahi chahiye.`,
        plan: plan.id,
        currency,
        gateway,
        status: "placeholder",
        missingEnv: missing,
      },
      { headers: { "x-request-id": requestId } },
    );
  }

  // TODO(gateway accounts): create Stripe Checkout Session / Razorpay
  // subscription (idempotency key: `${familyId}:${plan.id}`) and
  // return { url }. Webhooks already handle the subscription lifecycle.
  return NextResponse.json(
    {
      message: "Gateway keys mil gayi hain — checkout session banana baaki hai (TODO).",
      status: "keys_present_not_wired",
      plan: plan.id,
      currency,
      gateway,
    },
    { headers: { "x-request-id": requestId } },
  );
}
