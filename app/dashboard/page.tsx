import Link from "next/link";
import AdminControls from "@/components/AdminControls";
import { buildDashboard } from "@/lib/dashboard-data";

export const metadata = { title: "Family dashboard — Kinara Care" };
export const dynamic = "force-dynamic";

/**
 * Family Admin dashboard. Data comes from lib/dashboard-data (same
 * payload as GET /api/dashboard): stored family/settings when an
 * onboarding exists, demo report until the voice pipeline writes real
 * call summaries.
 */
export default async function DashboardPage() {
  const data = await buildDashboard();
  const { family, plan, settings, daily } = data;

  return (
    <section className="section">
      <div className="dash-head">
        <div>
          <h2 style={{ textAlign: "left" }}>Hello, {family.adminName}</h2>
          <p className="muted">
            {family.parentName} · {family.parentCity} · {plan.name} (${plan.usd} / ₹
            {plan.inr.toLocaleString("en-IN")}) ·{" "}
            {settings.appEnabled ? "📱 App + call" : "📞 Phone call"} ·{" "}
            <span className="pill pill-green">
              {family.status === "trial" ? "7-day free trial" : family.status}
            </span>
            {data.demo && <> · sample data</>}
          </p>
        </div>
        <Link href="/pricing" className="btn btn-small">Manage plan</Link>
      </div>

      <div className="grid">
        <article className="tile" style={{ gridColumn: "span 2" }}>
          <span className="pill pill-green">✅ Today’s call completed · {daily.callTimeLabel}</span>
          <h3 style={{ marginTop: 12 }}>{family.parentName} is doing well today 😊</h3>
          {daily.quote && <p>&ldquo;{daily.quote}&rdquo;</p>}
          <div>
            <div className="report-row"><span>😊 Mood</span><strong>{daily.mood}</strong></div>
            <div className="report-row"><span>🍽️ Meals</span><strong>{daily.food}</strong></div>
            <div className="report-row"><span>😴 Sleep</span><strong>{daily.sleep}</strong></div>
            <div className="report-row"><span>💊 Medication</span><strong>{daily.medicinesTaken}</strong></div>
            {daily.discomfort && (
              <div className="report-row"><span>🦵 Discomfort</span><strong>{daily.discomfort}</strong></div>
            )}
            <div className="report-row"><span>📞 Next call</span><strong>{daily.nextCallLabel}</strong></div>
          </div>
        </article>

        <article className="tile">
          <h3>💊 Medication</h3>
          {family.medicines.length > 0 ? (
            family.medicines.map((m) => (
              <div className="report-row" key={m.name}>
                <span>{m.name}</span>
                <strong>{m.note ?? m.time ?? "—"}</strong>
              </div>
            ))
          ) : (
            <p className="muted">Add the medication list during onboarding.</p>
          )}
          <p className="muted">
            Medication adherence this week: <strong>{data.weekly.medicineAdherencePct}%</strong>
          </p>
        </article>

        <article className="tile">
          <h3>🚨 Emergency ladder</h3>
          <div className="report-row"><span>1. You (Admin, WhatsApp)</span><strong>Alert within 2 min</strong></div>
          <div className="report-row"><span>2. Kinara human care team</span><strong>Callback within 10 min</strong></div>
          <div className="report-row"><span>3. {family.localContactName} (local)</span><strong>Within 15 min</strong></div>
          <p className="muted">
            If a call is missed: retry in 30 minutes → retry in 2 hours → family alert. Three missed days in a row triggers a human call and your local contact.
          </p>
        </article>

        <article className="tile" style={{ gridColumn: "span 2" }}>
          <h3>📅 This week at a glance</h3>
          <div className="week">
            {data.week.map((d) => (
              <div key={d.day} className="day">
                <div>{d.day}</div>
                <div style={{ fontSize: "1.4rem" }}>{d.mood}</div>
                <div>💊 {d.meds}</div>
              </div>
            ))}
          </div>
          <p className="muted">
            A full weekly report arrives on WhatsApp and email every Sunday. Calls completed: {data.weekly.callsCompleted} of {data.weekly.callsScheduled}.
          </p>
        </article>

        <AdminControls initial={settings} />

        <article className="tile">
          <h3>📞 Upcoming calls</h3>
          {data.upcomingCalls.map((c) => (
            <div className="report-row" key={c.at}>
              <span>{c.label} ({c.slot === "morning" ? "morning" : "evening"})</span>
              <strong>{c.channel === "app" ? "📱 App" : "📞 Phone"}</strong>
            </div>
          ))}
          <p className="muted">Shown in your parent’s time zone ({family.parentCity}).</p>
        </article>

        <article className="tile" style={{ gridColumn: "span 2" }}>
          <h3>💬 WhatsApp report preview</h3>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              fontFamily: "system-ui, sans-serif",
              fontSize: ".92rem",
              background: "var(--cream)",
              borderRadius: 14,
              padding: 16,
            }}
          >
            {data.whatsappPreview.daily}
          </pre>
          <p className="muted">
            This is the report your family receives on WhatsApp every day (once WhatsApp Business API approval is complete). The weekly report arrives on Sundays.
          </p>
        </article>

        <article className="tile">
          <h3>👨‍👩‍👧 Family</h3>
          <div className="report-row"><span>{family.adminName} (you)</span><strong>Admin</strong></div>
          <p className="muted">Invite your siblings — everyone receives the report, and only one person pays.</p>
          <p><Link href="/login">Admin sign-in</Link></p>
        </article>
      </div>

      <p className="notice" style={{ marginTop: 28 }}>
        {data.demo
          ? "This is a sample dashboard. Once you complete onboarding, your parent’s information will appear here, and real reports will follow each daily call or app conversation."
          : "Reports are sample data for now. Real reports will appear here and on WhatsApp after each daily call or app conversation."}
      </p>
    </section>
  );
}
