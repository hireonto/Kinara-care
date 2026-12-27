import type { PlanId } from "@/lib/domain";

/**
 * Billing gateway configuration — which env vars each plan/currency
 * needs, reported as *names only* (never values) so the super-admin
 * console and checkout can say exactly what is missing.
 *
 * USD → Stripe Checkout (STRIPE_SECRET_KEY + STRIPE_PRICE_<PLAN>_USD)
 * INR → Razorpay Subscriptions (RAZORPAY_KEY_ID/SECRET + RAZORPAY_PLAN_<PLAN>_INR)
 * Keys arrive via secure entry / secret manager only.
 */

export type Gateway = "stripe" | "razorpay";

export function gatewayFor(currency: "usd" | "inr"): Gateway {
  return currency === "usd" ? "stripe" : "razorpay";
}

export function requiredEnv(gateway: Gateway, planId: PlanId): string[] {
  const plan = planId.toUpperCase();
  return gateway === "stripe"
    ? ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", `STRIPE_PRICE_${plan}_USD`]
    : ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", `RAZORPAY_PLAN_${plan}_INR`];
}

export function missingEnv(gateway: Gateway, planId: PlanId): string[] {
  return requiredEnv(gateway, planId).filter((name) => !process.env[name]);
}

export function gatewayPlanRef(gateway: Gateway, planId: PlanId): string | undefined {
  const plan = planId.toUpperCase();
  return gateway === "stripe"
    ? process.env[`STRIPE_PRICE_${plan}_USD`]
    : process.env[`RAZORPAY_PLAN_${plan}_INR`];
}

export function billingStatus(): Record<Gateway, { configured: boolean; missing: string[] }> {
  const plans: PlanId[] = ["basic", "plus", "care"];
  const forGateway = (gateway: Gateway) => {
    const missing = [...new Set(plans.flatMap((p) => missingEnv(gateway, p)))];
    return { configured: missing.length === 0, missing };
  };
  return { stripe: forGateway("stripe"), razorpay: forGateway("razorpay") };
}
