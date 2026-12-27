import PricingCards from "@/components/PricingCards";

export const metadata = { title: "Pricing — Kinara Care" };

export default function PricingPage() {
  return (
    <section className="section">
      <h2>Pricing — peace of mind, no surprises</h2>
      <p className="center muted">
        Starting at $49/month for families in the US and abroad, and ₹999/month in India. Secure payment via Stripe (USD) or Razorpay/UPI (INR). Pause or cancel anytime.
      </p>
      <PricingCards />
    </section>
  );
}
