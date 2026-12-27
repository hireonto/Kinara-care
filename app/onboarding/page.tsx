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
        setServerMessage(data.message ?? "Something went wrong. Please try again.");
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
      setServerMessage("We could not reach the server. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <section className="section">
        <div className="success">
          <h2>Thank you! Kinara is getting ready for {parentName || "your parent"}.</h2>
          <p>
            {serverMessage ||
              "Your 7-day free trial is set up. No call has been placed and no payment has been taken yet."}
            {channel === "call" ? " Before the first call, we will let your parent know by WhatsApp or SMS which number the call will come from," : " We will help set up the Kinara app on your parent’s phone and show them the large Tovia button,"}
            and on the first call we will ask for their consent before continuing.
          </p>
          <p><Link href="/dashboard" className="btn">View your family dashboard →</Link></p>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <h2>Add your parent ❤️</h2>
      <p className="center muted">
        It takes about 10 minutes. You will be the Family Admin — you choose the plan, add your parent, and pick phone calls or the app. Your parent never has to manage anything: they simply answer the call or tap one large button in the app.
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
          <legend>👨‍👩‍👧 Your details (Family Admin)</legend>
          <div className="two">
            <label className="field">Your name
              <input required name="adminName" placeholder="e.g. Priya Sharma" />
            </label>
            <label className="field">Email
              <input required type="email" name="adminEmail" placeholder="you@example.com" />
            </label>
          </div>
          <div className="two">
            <label className="field">Where do you live?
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
            <label className="field">WhatsApp number (for daily reports)
              <input required name="adminWhatsapp" placeholder="+1 …" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>🌅 Your parent’s details</legend>
          <div className="two">
            <label className="field">Parent’s name
              <input required name="parentName" placeholder="e.g. Kamla Devi"
                value={parentName} onChange={(e) => setParentName(e.target.value)} />
            </label>
            <label className="field">Relationship
              <select name="relation" defaultValue="mother">
                <option value="mother">Mother</option>
                <option value="father">Father</option>
                <option value="both">Both parents</option>
                <option value="other">Other family elder</option>
              </select>
            </label>
          </div>
          <div className="two">
            <label className="field">Parent’s phone number
              <input required name="parentPhone" placeholder="+91 …" />
            </label>
            <label className="field">City
              <input required name="parentCity" placeholder="e.g. Lucknow, India" />
            </label>
          </div>
          <div className="two">
            <label className="field">Age
              <input type="number" min={50} max={110} name="parentAge" placeholder="72" />
            </label>
            <label className="field">Call language
              <select name="language" defaultValue="hi">
                <option value="hi">Hindi</option>
                <option value="en">English</option>
                <option value="hi-en">Hindi + English</option>
                <option value="pa">Punjabi (coming soon)</option>
                <option value="bn">Bengali (coming soon)</option>
                <option value="ta">Tamil (coming soon)</option>
                <option value="te">Telugu (coming soon)</option>
                <option value="mr">Marathi (coming soon)</option>
                <option value="es">Spanish — US (coming soon)</option>
              </select>
            </label>
          </div>
          <label className="field">Health notes (optional — e.g. blood pressure, diabetes, knee pain)
            <textarea name="healthNotes" rows={2} placeholder="Share only what we should keep in mind on calls. We do not provide medical diagnosis." />
          </label>
        </fieldset>

        <fieldset>
          <legend>📞 Daily calls</legend>
          <div className="two">
            <label className="field">Call time (in your parent’s time zone)
              <input type="time" name="callTime" defaultValue="09:00" required />
            </label>
            <label className="field">How often?
              <select name="frequency" defaultValue="daily1">
                <option value="daily1">Once a day (Basic)</option>
                <option value="daily2">Twice a day — morning + evening (Plus)</option>
                <option value="weekdays">Weekdays only</option>
              </select>
            </label>
          </div>
          <label className="field">Voice
            <select name="voice" defaultValue="female">
              <option value="female">Female voice</option>
              <option value="male">Male voice</option>
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>📱 How will your parent connect? (your choice)</legend>
          <label className="field">Choose an option
            <select name="channel" value={channel} onChange={(e) => {
              setChannel(e.target.value);
              // App needs Plus/Care; normal call maps to Basic.
              if (e.target.value !== "call" && plan === "basic") setPlan("plus");
              if (e.target.value === "call") setPlan("basic");
            }}>
              <option value="call">📞 Regular phone call — no smartphone needed (Basic $49)</option>
              <option value="app">📱 Kinara mobile app — Tovia speaks reminders, and your parent can ask questions (Plus/Care)</option>
              <option value="both">Both — app + regular call backup (Plus/Care)</option>
            </select>
          </label>
          {channel !== "call" && (
            <p className="muted">The app is included in Plus ($79) and Care ($129). We will help set it up on your parent’s phone — one large Tovia button, reminders, and an emergency button.</p>
          )}
          {channel === "call" && (
            <p className="muted">Basic includes a daily call on a regular phone. You can upgrade to Plus and turn on the app anytime from your admin dashboard.</p>
          )}
        </fieldset>

        <fieldset>
          <legend>💊 Medication</legend>
          <label className="field">Medication + time (one per line)
            <textarea name="medicines" rows={4}
              placeholder={"Amlodipine 5mg — 8:00 AM\nMetformin 500mg — 9:00 PM after dinner"} />
          </label>
        </fieldset>

        <fieldset>
          <legend>🚨 Emergency contacts</legend>
          <div className="two">
            <label className="field">Local contact name (neighbor or relative)
              <input required name="localName" placeholder="e.g. Ramesh Kumar" />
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
          <label className="field">Choose your plan (7-day free trial, no card required)
            <select name="plan" value={plan} onChange={(e) => {
              setPlan(e.target.value);
              if (e.target.value === "basic") setChannel("call");
              if (e.target.value !== "basic" && channel === "call") setChannel("both");
            }}>
              <option value="basic">Kinara Basic — $49 / ₹999 · regular phone call</option>
              <option value="plus">Kinara Plus — $79 / ₹1,799 · call + mobile app (Tovia)</option>
              <option value="care">Kinara Care — $129 / ₹3,499 · call + mobile app + care manager</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" name="consentDeclared" required />
            <span>
              I confirm that my parent knows about this service. On the first call, Kinara’s AI will identify itself as AI and ask for their consent, and my parent can stop calls at any time.
            </span>
          </label>
        </fieldset>

        <button type="submit" className="btn" style={{ width: "100%" }} disabled={submitting}>
          {submitting ? "Saving…" : "Start my 7-day free trial"}
        </button>
        <p className="muted center" style={{ fontFamily: "system-ui, sans-serif", fontSize: ".88rem" }}>
          No card required for the trial. No call or payment happens now — the first call is placed at your scheduled time once telephony setup is complete.
        </p>
      </form>
    </section>
  );
}
