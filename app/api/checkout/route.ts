import { NextResponse } from "next/server";
import { plans } from "@/lib/plans";

/**
 * Subscription checkout placeholder.
 *
 * USD (NRI / US)  -> Stripe Checkout (STRIPE_SECRET_KEY + STRIPE_PRICE_*_USD)
 * INR (India)     -> Razorpay Subscriptions (RAZORPAY_KEY_ID/SECRET + RAZORPAY_PLAN_*_INR)
 *
 * No real keys are committed. When keys are added via secure entry,
 * create the gateway session here and return { url }.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    planId?: string;
    currency?: string;
  };
  const plan = plans.find((p) => p.id === body.planId);
  if (!plan) {
    return NextResponse.json({ message: "Plan nahi mila." }, { status: 400 });
  }

  const currency = body.currency === "inr" ? "inr" : "usd";
  const gatewayReady =
    currency === "usd"
      ? Boolean(process.env.STRIPE_SECRET_KEY)
      : Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  if (!gatewayReady) {
    return NextResponse.json({
      message:
        currency === "usd"
          ? `${plan.name} ($${plan.usd}/month) — Stripe checkout setup ho raha hai. Tab tak 7-day free trial shuru karein, card nahi chahiye.`
          : `${plan.name} (₹${plan.inr}/month) — Razorpay/UPI checkout setup ho raha hai. Tab tak 7-day free trial shuru karein, card nahi chahiye.`,
      plan: plan.id,
      currency,
      gateway: currency === "usd" ? "stripe" : "razorpay",
      status: "placeholder",
    });
  }

  // TODO: create Stripe Checkout Session / Razorpay subscription and return { url }.
  return NextResponse.json({
    message: "Gateway keys mil gayi hain — checkout session banana baaki hai (TODO).",
    status: "keys_present_not_wired",
  });
}
