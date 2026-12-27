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
          <h2 style={{ textAlign: "left" }}>Namaste, {family.adminName} 🙏</h2>
          <p className="muted">
            {family.parentName} · {family.parentCity} · {plan.name} (${plan.usd} / ₹
            {plan.inr.toLocaleString("en-IN")}) ·{" "}
            {settings.appEnabled ? "📱 App + call" : "📞 Normal call"} ·{" "}
            <span className="pill pill-green">
              {family.status === "trial" ? "7-day free trial" : family.status}
            </span>
            {data.demo && <> · demo data</>}
          </p>
        </div>
        <Link href="/pricing" className="btn btn-small">Plan manage karein</Link>
      </div>

      <div className="grid">
        <article className="tile" style={{ gridColumn: "span 2" }}>
          <span className="pill pill-green">✅ Aaj ki call ho gayi · {daily.callTimeLabel}</span>
          <h3 style={{ marginTop: 12 }}>{family.parentName} aaj achhe hain 😊</h3>
          {daily.quote && <p>&ldquo;{daily.quote}&rdquo;</p>}
          <div>
            <div className="report-row"><span>😊 Mood</span><strong>{daily.mood}</strong></div>
            <div className="report-row"><span>🍽️ Khana</span><strong>{daily.food}</strong></div>
            <div className="report-row"><span>😴 Neend</span><strong>{daily.sleep}</strong></div>
            <div className="report-row"><span>💊 Dawai</span><strong>{daily.medicinesTaken}</strong></div>
            {daily.discomfort && (
              <div className="report-row"><span>🦵 Takleef</span><strong>{daily.discomfort}</strong></div>
            )}
            <div className="report-row"><span>📞 Agli call</span><strong>{daily.nextCallLabel}</strong></div>
          </div>
        </article>

        <article className="tile">
          <h3>💊 Dawai</h3>
          {family.medicines.length > 0 ? (
            family.medicines.map((m) => (
              <div className="report-row" key={m.name}>
                <span>{m.name}</span>
                <strong>{m.note ?? m.time ?? "—"}</strong>
              </div>
            ))
          ) : (
            <p className="muted">Dawai list onboarding mein add karein.</p>
          )}
          <p className="muted">
            Is hafte dawai adherence: <strong>{data.weekly.medicineAdherencePct}%</strong>
          </p>
        </article>

        <article className="tile">
          <h3>🚨 Emergency ladder</h3>
          <div className="report-row"><span>1. Aap (Admin, WhatsApp)</span><strong>2 min mein alert</strong></div>
          <div className="report-row"><span>2. Kinara human team</span><strong>10 min call-back</strong></div>
          <div className="report-row"><span>3. {family.localContactName} (local)</span><strong>15 min mein</strong></div>
          <p className="muted">
            Missed call par: 30 min mein retry → 2 ghante mein retry → family alert.
            3 din lagatar miss = human call + local contact.
          </p>
        </article>

        <article className="tile" style={{ gridColumn: "span 2" }}>
          <h3>📅 Is hafte kaisi rahi</h3>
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
            Sunday ko poori weekly report WhatsApp + email par milegi. Calls:{" "}
            {data.weekly.callsCompleted}/{data.weekly.callsScheduled} ho gayi.
          </p>
        </article>

        <AdminControls initial={settings} />

        <article className="tile">
          <h3>📞 Aane wali calls</h3>
          {data.upcomingCalls.map((c) => (
            <div className="report-row" key={c.at}>
              <span>{c.label} ({c.slot === "morning" ? "subah" : "shaam"})</span>
              <strong>{c.channel === "app" ? "📱 App" : "📞 Phone"}</strong>
            </div>
          ))}
          <p className="muted">Parent ke timezone ({family.parentCity}) ke hisaab se.</p>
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
            Yehi report roz family ke WhatsApp par jayegi (WhatsApp Business API
            approval ke baad). Weekly report Sunday ko.
          </p>
        </article>

        <article className="tile">
          <h3>👨‍👩‍👧 Family</h3>
          <div className="report-row"><span>{family.adminName} (aap)</span><strong>Admin</strong></div>
          <p className="muted">Bhai-behen ko invite karein — report sabko milegi, paisa ek hi dega.</p>
          <p><Link href="/login">Admin login (demo)</Link></p>
        </article>
      </div>

      <p className="notice" style={{ marginTop: 28 }}>
        {data.demo
          ? "Ye demo dashboard hai — onboarding karte hi aapke parent ki jaankari yahan dikhegi. Asli report roz ki voice call / app baatcheet ke baad aayegi."
          : "Report abhi demo hai — asli report roz ki voice call / app baatcheet ke baad yahin aur WhatsApp par aayegi."}
      </p>
    </section>
  );
}
