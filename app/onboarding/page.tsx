"use client";

import { useState } from "react";
import Link from "next/link";

export default function OnboardingPage() {
  const [done, setDone] = useState(false);
  const [parentName, setParentName] = useState("");
  const [plan, setPlan] = useState("plus");
  const [channel, setChannel] = useState("app");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverMessage, setServerMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setServerMessage("");
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries()) as Record<string, unknown>;
    payload.planId = plan;
    payload.channel = channel;
    payload.consentDeclared = form.get("consentDeclared") === "on";
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Record<string, string>;
        familyId?: string;
      };
      if (!res.ok) {
        setErrors(data.errors ?? {});
        setServerMessage(data.message ?? "Kuch gadbad hui, dobara try karein.");
        return;
      }
      try {
        if (data.familyId) window.localStorage.setItem("kinara-family-id", data.familyId);
      } catch {
        // Storage unavailable — dashboard falls back to latest family.
      }
      setServerMessage(data.message ?? "");
      setDone(true);
    } catch {
      setServerMessage("Server se connect nahi ho paya. Internet check karke dobara try karein.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <section className="section">
        <div className="success">
          <h2>🙏 Dhanyavaad! {parentName || "Aapke parent"} ka Kinara saath shuru ho raha hai.</h2>
          <p>
            {serverMessage ||
              "7-day free trial set ho gaya hai (abhi koi call ya payment nahi hua)."}
            {channel === "call" ? " Pehli call se pehle hum parent ko WhatsApp/SMS par bata denge ki call kis number se aayegi," : " Hum parent ke phone par Kinara app setup karne mein madad karenge, Tovia ka bada button samjhayenge,"}
            aur pehli call par unki consent li jayegi.
          </p>
          <p><Link href="/dashboard" className="btn">Family dashboard dekhein →</Link></p>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <h2>Parent ko add karein ❤️</h2>
      <p className="center muted">
        Sirf 10 minute. Aap Family Admin honge — plan, parent aur call/app option sab aap choose karenge.
        Parent ko kuch manage nahi karna: sirf call uthana hai ya app ka bada button dabana hai.
      </p>
      <form className="form" onSubmit={handleSubmit}>
        {(serverMessage || Object.keys(errors).length > 0) && (
          <div className="notice" role="alert" style={{ textAlign: "left" }}>
            {serverMessage && <p style={{ margin: "0 0 6px" }}>{serverMessage}</p>}
            {Object.values(errors).map((msg) => (
              <p key={msg} style={{ margin: "2px 0" }}>• {msg}</p>
            ))}
          </div>
        )}
        <fieldset>
          <legend>👨‍👩‍👧 Aapki jaankari (Family Admin)</legend>
          <div className="two">
            <label className="field">Aapka naam
              <input required name="adminName" placeholder="e.g. Priya Sharma" />
            </label>
            <label className="field">Email
              <input required type="email" name="adminEmail" placeholder="you@example.com" />
            </label>
          </div>
          <div className="two">
            <label className="field">Aap kahan rehte hain?
              <select name="adminCountry" defaultValue="US">
                <option value="US">United States</option>
                <option value="IN">India</option>
                <option value="CA">Canada</option>
                <option value="GB">United Kingdom</option>
                <option value="AE">UAE</option>
                <option value="AU">Australia</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label className="field">WhatsApp number (report ke liye)
              <input required name="adminWhatsapp" placeholder="+1 …" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>🌅 Parent ki jaankari</legend>
          <div className="two">
            <label className="field">Parent ka naam
              <input required name="parentName" placeholder="e.g. Kamla Devi (Maa)"
                value={parentName} onChange={(e) => setParentName(e.target.value)} />
            </label>
            <label className="field">Rishta
              <select name="relation" defaultValue="mother">
                <option value="mother">Maa / Mother</option>
                <option value="father">Papa / Father</option>
                <option value="both">Maa + Papa (dono)</option>
                <option value="other">Other family elder</option>
              </select>
            </label>
          </div>
          <div className="two">
            <label className="field">Parent ka phone number
              <input required name="parentPhone" placeholder="+91 …" />
            </label>
            <label className="field">Sheher / City
              <input required name="parentCity" placeholder="e.g. Lucknow, India" />
            </label>
          </div>
          <div className="two">
            <label className="field">Umar (age)
              <input type="number" min={50} max={110} name="parentAge" placeholder="72" />
            </label>
            <label className="field">Bhasha / Language
              <select name="language" defaultValue="hi">
                <option value="hi">Hindi</option>
                <option value="en">English</option>
                <option value="hi-en">Hindi + English mix</option>
                <option value="pa">Punjabi (jald)</option>
                <option value="bn">Bengali (jald)</option>
                <option value="ta">Tamil (jald)</option>
                <option value="te">Telugu (jald)</option>
                <option value="mr">Marathi (jald)</option>
                <option value="es">Spanish — US (jald)</option>
              </select>
            </label>
          </div>
          <label className="field">Health notes (optional — e.g. BP, sugar, ghutne ka dard)
            <textarea name="healthNotes" rows={2} placeholder="Sirf wahi likhein jo call mein dhyaan rakhna hai. Hum diagnosis nahi karte." />
          </label>
        </fieldset>

        <fieldset>
          <legend>📞 Roz ki call</legend>
          <div className="two">
            <label className="field">Call ka time (parent ke time par)
              <input type="time" name="callTime" defaultValue="09:00" required />
            </label>
            <label className="field">Kitni baar?
              <select name="frequency" defaultValue="daily1">
                <option value="daily1">Roz 1 baar (Basic)</option>
                <option value="daily2">Roz 2 baar — subah + shaam (Plus)</option>
                <option value="weekdays">Sirf weekdays</option>
              </select>
            </label>
          </div>
          <label className="field">Awaaz / Voice
            <select name="voice" defaultValue="female">
              <option value="female">Mahila awaaz (beti jaisi)</option>
              <option value="male">Purush awaaz (bete jaisi)</option>
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>📱 Parent kaise judenge? (Admin choice)</legend>
          <label className="field">Option chunein
            <select name="channel" value={channel} onChange={(e) => {
              setChannel(e.target.value);
              // App needs Plus/Care; normal call maps to Basic.
              if (e.target.value !== "call" && plan === "basic") setPlan("plus");
              if (e.target.value === "call") setPlan("basic");
            }}>
              <option value="call">📞 Normal phone call — smartphone nahi chahiye (Basic $49)</option>
              <option value="app">📱 Kinara mobile app — Tovia reminder bolegi, parent sawal bhi pooch sakenge (Plus/Care)</option>
              <option value="both">Dono — app + normal call backup (Plus/Care)</option>
            </select>
          </label>
          {channel !== "call" && (
            <p className="muted">App Plus ($79) aur Care ($129) plan mein included hai. Hum parent ke phone par app setup mein madad karenge — ek bada Tovia button, reminder aur emergency button.</p>
          )}
          {channel === "call" && (
            <p className="muted">Basic plan mein roz normal phone call aayegi. Baad mein kabhi bhi Plus par upgrade karke app on kar sakte hain — admin dashboard se.</p>
          )}
        </fieldset>

        <fieldset>
          <legend>💊 Dawaiyaan</legend>
          <label className="field">Dawai ka naam + time (har line mein ek)
            <textarea name="medicines" rows={4}
              placeholder={"Amlodipine 5mg — subah 8 baje\nMetformin 500mg — khane ke baad raat 9 baje"} />
          </label>
        </fieldset>

        <fieldset>
          <legend>🚨 Emergency contacts</legend>
          <div className="two">
            <label className="field">Local contact naam (padosi / rishtedaar)
              <input required name="localName" placeholder="e.g. Ramesh bhaiya" />
            </label>
            <label className="field">Local contact phone
              <input required name="localPhone" placeholder="+91 …" />
            </label>
          </div>
          <div className="two">
            <label className="field">Family doctor (optional)
              <input name="doctorName" placeholder="Dr. …" />
            </label>
            <label className="field">Doctor phone (optional)
              <input name="doctorPhone" placeholder="+91 …" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>💳 Plan</legend>
          <label className="field">Plan chunein (7 din free trial, card nahi chahiye)
            <select name="plan" value={plan} onChange={(e) => {
              setPlan(e.target.value);
              if (e.target.value === "basic") setChannel("call");
              if (e.target.value !== "basic" && channel === "call") setChannel("both");
            }}>
              <option value="basic">Kinara Basic — $49 / ₹999 · normal phone call</option>
              <option value="plus">Kinara Plus — $79 / ₹1,799 · call + mobile app (Tovia)</option>
              <option value="care">Kinara Care — $129 / ₹3,499 · call + mobile app + care manager</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" name="consentDeclared" required />
            <span>
              Main confirm karta/karti hoon ki parent ko is service ke baare mein pata hai.
              Pehli call par Kinara AI apne aap ko AI batakar unki consent legi,
              aur parent kabhi bhi call band kar sakte hain.
            </span>
          </label>
        </fieldset>

        <button type="submit" className="btn" style={{ width: "100%" }} disabled={submitting}>
          {submitting ? "Save ho raha hai…" : "7-day free trial shuru karein 🙏"}
        </button>
        <p className="muted center" style={{ fontFamily: "system-ui, sans-serif", fontSize: ".88rem" }}>
          Trial mein card nahi chahiye. Abhi koi call/payment nahi hoga — pehli
          call telephony setup ke baad scheduled time par jayegi.
        </p>
      </form>
    </section>
  );
}
