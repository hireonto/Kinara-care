import Link from "next/link";
import PricingCards from "@/components/PricingCards";

export default function Home() {
  return (
    <>
      <section className="hero">
        <p className="muted">🌅 Kinara Care · for families living apart</p>
        <h1>Close to home,<br /><em>wherever you are.</em></h1>
        <p className="sub">
          Whether you live in New York, Toronto, or Bengaluru, your parents receive a
          warm daily voice check-in in the language they are most comfortable with —
          Hindi or English. We gently ask how they are feeling, remind them about
          medication, and send you a daily WhatsApp report. No smartphone? They get a
          regular phone call. Have a smartphone? They can talk to Tovia in the Kinara
          app. Either way, no parent is left out.
        </p>
        <div className="hero-cta">
          <Link href="/onboarding" className="btn">Start your 7-day free trial ❤️</Link>
          <Link href="/dashboard" className="btn btn-ghost">See a sample family report</Link>
        </div>
        <p className="trust">
          Hindi &amp; English calls · Parents in India &amp; the US · Our AI always
          identifies itself as AI · Parents can stop calls at any time
        </p>
      </section>

      <section className="section" id="how">
        <h2>How it works</h2>
        <p className="center muted">
          Set up in about 10 minutes. As the Family Admin — the son or daughter who
          pays — you choose the plan, add your parent, and decide between phone
          calls and the app.
        </p>
        <div className="grid steps">
          <div className="tile step">
            <div className="icon">👨‍👩‍👧</div>
            <h3>1. Add your parent</h3>
            <p>Their name, preferred language, call time, medication list, and emergency contacts. That is all we need.</p>
          </div>
          <div className="tile step">
            <div className="icon">📞</div>
            <h3>2. A warm daily call</h3>
            <p>
              &ldquo;Hello, this is Kinara, calling on behalf of your daughter. How are
              you feeling today? Have you eaten? Have you taken your medication?&rdquo;
              — spoken slowly and clearly, in their language.
            </p>
          </div>
          <div className="tile step">
            <div className="icon">💌</div>
            <h3>3. A daily report for you</h3>
            <p>
              A short WhatsApp update on mood, meals, sleep, and medication — peace of
              mind when all is well, and an immediate alert if something seems wrong.
            </p>
          </div>
          <div className="tile step">
            <div className="icon">🚨</div>
            <h3>4. Fast help in an emergency</h3>
            <p>
              If a call goes unanswered or your parent mentions feeling unwell, we alert
              you first, then your local contact, then our human care team — within minutes.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="quote">
          &ldquo;The hardest part of living far away is not knowing — did Mom take her
          medication? Did Dad eat today? Kinara brings that answer home, every day.&rdquo;
        </p>
        <p className="center muted">— the thought behind every family we serve</p>
        <div className="grid">
          <div className="tile">
            <div className="icon">🗣️</div>
            <h3>Their language, their pace</h3>
            <p>Hindi and English today, with more regional languages coming soon. A calm, clear voice designed for older adults.</p>
          </div>
          <div className="tile">
            <div className="icon">💊</div>
            <h3>Medication, never forgotten</h3>
            <p>Reminders during the call and on WhatsApp, with confirmation. If a dose is missed, your family is notified.</p>
          </div>
          <div className="tile">
            <div className="icon">🤝</div>
            <h3>AI, backed by real people</h3>
            <p>AI handles the daily conversation; our human team steps in when it matters most. And we never pretend — our AI always says it is AI.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Two ways to stay close — for every parent</h2>
        <p className="center muted">You decide which option is active. Your parent never has to manage anything.</p>
        <div className="grid">
          <div className="tile">
            <div className="icon">📞</div>
            <h3>Regular phone call · Basic $49</h3>
            <p>No smartphone? No problem. A warm daily call on their regular phone, medication reminders, and a WhatsApp report for your family.</p>
          </div>
          <div className="tile">
            <div className="icon">📱</div>
            <h3>Kinara mobile app · Plus &amp; Care</h3>
            <p>
              One large button on your parent&rsquo;s phone. Tovia speaks reminders out
              loud, and your parent can ask questions back — &ldquo;When is my doctor&rsquo;s
              appointment?&rdquo; An emergency button is always right there.
            </p>
          </div>
          <div className="tile">
            <div className="icon">👨‍👩‍👧</div>
            <h3>You are in control</h3>
            <p>
              The son or daughter who pays is the Family Admin — choose the plan, add
              your parent, turn the app on or off, and change call times anytime.
            </p>
          </div>
        </div>
      </section>

      <section className="section" id="pricing">
        <h2>Peace of mind, for less than a coffee a day</h2>
        <p className="center muted">
          Priced in dollars for families in the US and abroad, and in rupees for
          families in India. Start with a 7-day free trial — no card required.
        </p>
        <PricingCards />
      </section>
    </>
  );
}
