import Link from "next/link";
import PricingCards from "@/components/PricingCards";

export default function Home() {
  return (
    <>
      <section className="hero">
        <p className="muted">🌅 Kinara Care · for families living apart</p>
        <h1>Close to home,<br /><em>wherever you are.</em></h1>
        <p className="sub">
          Aap chahe New York mein ho ya Bengaluru mein — Maa-Papa ko roz ek pyaari si
          voice call jayegi, unki bhasha mein. Dawai ki yaad, tabiyat ki khabar,
          aur aapko roz WhatsApp par report. Smartphone nahi hai to normal phone call, smartphone hai to Kinara app mein Tovia se baat — dono options hain, koi parent chhootega nahi.
        </p>
        <div className="hero-cta">
          <Link href="/onboarding" className="btn">Start 7-day free trial ❤️</Link>
          <Link href="/dashboard" className="btn btn-ghost">See a family report</Link>
        </div>
        <p className="trust">
          🙏 Hindi + English · 🇮🇳 India &amp; 🇺🇸 US parents · AI hamesha sach bolti hai ki wo AI hai ·
          Parent kabhi bhi call band kar sakte hain
        </p>
      </section>

      <section className="section" id="how">
        <h2>Kaise kaam karta hai?</h2>
        <p className="center muted">10 minute mein setup. Admin (pay karne wala beta/beti) sab choose karta hai — plan, parent, call ya app.</p>
        <div className="grid steps">
          <div className="tile step">
            <div className="icon">👨‍👩‍👧</div>
            <h3>1. Aap parent ko add karein</h3>
            <p>Naam, bhasha, call ka time, dawai ki list aur emergency contacts — bas itna.</p>
          </div>
          <div className="tile step">
            <div className="icon">📞</div>
            <h3>2. Roz pyaari si call</h3>
            <p>
              &ldquo;Namaste Maa ji, main Kinara hoon, aapke bete ne bheja hai. Aaj tabiyat kaisi hai?
              Khana khaya? Dawai li?&rdquo; — dheere, saaf, unki bhasha mein.
            </p>
          </div>
          <div className="tile step">
            <div className="icon">💌</div>
            <h3>3. Aapko roz report</h3>
            <p>WhatsApp par chhoti si report: mood, khana, neend, dawai — sab theek hai to sukoon, kuch gadbad ho to turant alert.</p>
          </div>
          <div className="tile step">
            <div className="icon">🚨</div>
            <h3>4. Emergency mein turant</h3>
            <p>Call na uthe ya takleef ki baat ho to pehle aapko, phir local contact ko, phir hamari human team ko — minuteon mein.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="quote">
          &ldquo;Door rehkar sabse zyada dard yahi hota hai — Maa ne dawai li ya nahi,
          khana khaya ya nahi. Kinara wahi khabar roz ghar tak laata hai.&rdquo;
        </p>
        <p className="center muted">— har NRI bete-beti ke dil ki baat</p>
        <div className="grid">
          <div className="tile">
            <div className="icon">🗣️</div>
            <h3>Unki bhasha, unki raftaar</h3>
            <p>Hindi aur English aaj, regional bhashayein jald. Buzurgon ke liye dheere aur saaf awaaz.</p>
          </div>
          <div className="tile">
            <div className="icon">💊</div>
            <h3>Dawai kabhi na bhoolein</h3>
            <p>Call ke andar aur WhatsApp par reminder, confirmation ke saath. Miss ho to family ko khabar.</p>
          </div>
          <div className="tile">
            <div className="icon">🤝</div>
            <h3>AI + insaan, dono saath</h3>
            <p>AI roz baat karti hai, lekin mushkil ghadi mein hamari human team call karti hai. Jhooth kabhi nahi — AI apne aap ko AI hi kehti hai.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Do options — har parent ke liye</h2>
        <p className="center muted">Admin decide karega kaunsa option on rahega. Parent ko kuch manage nahi karna.</p>
        <div className="grid">
          <div className="tile">
            <div className="icon">📞</div>
            <h3>Normal phone call · Basic $49</h3>
            <p>Smartphone nahi hai? Koi baat nahi. Roz normal phone par pyaari si call, dawai reminder aur family ko WhatsApp report.</p>
          </div>
          <div className="tile">
            <div className="icon">📱</div>
            <h3>Kinara mobile app · Plus &amp; Care</h3>
            <p>Parent ke phone par ek bada button. Reminder time par Tovia bolegi, aur parent Tovia se sawal bhi pooch sakenge — &ldquo;Kal doctor ke paas kab jana hai?&rdquo; Emergency button bhi wahi.</p>
          </div>
          <div className="tile">
            <div className="icon">👨‍👩‍👧</div>
            <h3>Admin aap hain</h3>
            <p>Pay karne wala beta/beti hi Family Admin hai — plan choose karein, parent add karein, app on/off karein, call time badlein. Sab aapke haath mein.</p>
          </div>
        </div>
      </section>

      <section className="section" id="pricing">
        <h2>Ek chai se kam, roz ka sukoon</h2>
        <p className="center muted">NRI families ke liye dollar mein, India ke liye rupaye mein. 7 din free, card nahi chahiye.</p>
        <PricingCards />
      </section>
    </>
  );
}
