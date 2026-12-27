"use client";

import { useState } from "react";
import Link from "next/link";
import { plans } from "@/lib/plans";

export default function PricingCards() {
  const [currency, setCurrency] = useState<"usd" | "inr">("usd");
  const [status, setStatus] = useState<string>("");

  async function checkout(planId: string) {
    setStatus("Checkout khul raha hai…");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, currency }),
      });
      const data = (await res.json()) as { message?: string; url?: string };
      if (data.url) {
        window.location.assign(data.url);
        return;
      }
      setStatus(data.message ?? "Checkout jald aa raha hai. Pehle 7-day free trial shuru karein.");
    } catch {
      setStatus("Checkout abhi setup ho raha hai. 7-day free trial se shuru karein — card nahi chahiye.");
    }
  }

  return (
    <div>
      <div className="toggle" role="group" aria-label="Currency">
        <button className={currency === "usd" ? "active" : ""} onClick={() => setCurrency("usd")}>
          $ USD · NRI / US
        </button>
        <button className={currency === "inr" ? "active" : ""} onClick={() => setCurrency("inr")}>
          ₹ INR · India
        </button>
      </div>
      <div className="cards">
        {plans.map((plan) => (
          <article key={plan.id} className={`card ${plan.highlighted ? "card-hot" : ""}`}>
            {plan.highlighted && <span className="badge">Most loved ❤️</span>}
            <h3>{plan.name}</h3>
            <p className="price">
              {currency === "usd" ? `$${plan.usd}` : `₹${plan.inr.toLocaleString("en-IN")}`}
              <span>/month</span>
            </p>
            <p className="muted">{plan.tagline}</p>
            <p><span className="pill pill-peach">{plan.channel}</span></p>
            <ul>
              {plan.features.map((f) => (
                <li key={f}>✓ {f}</li>
              ))}
            </ul>
            <button className="btn" onClick={() => checkout(plan.id)}>
              {currency === "usd" ? "Subscribe with Stripe" : "Subscribe with Razorpay / UPI"}
            </button>
            <Link href="/onboarding" className="link-center">or start 7-day free trial →</Link>
          </article>
        ))}
      </div>
      {status && <p className="notice" role="status">{status}</p>}
      <p className="muted center">
        Dono parents ek ghar mein? +40% add-on. Pause ya cancel kabhi bhi, ek click mein.
        Pehle mahine 7-day money-back.
      </p>
    </div>
  );
}
