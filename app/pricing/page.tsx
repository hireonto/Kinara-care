import PricingCards from "@/components/PricingCards";

export const metadata = { title: "Pricing — Kinara Care" };

export default function PricingPage() {
  return (
    <section className="section">
      <h2>Pricing — sukoon, bina surprise ke</h2>
      <p className="center muted">
        $49/month se shuru NRI/US families ke liye, ₹999/month India ke liye.
        Stripe (USD) aur Razorpay/UPI (INR) se secure payment. Pause ya cancel kabhi bhi.
      </p>
      <PricingCards />
    </section>
  );
}
