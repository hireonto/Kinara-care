"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * Family Admin login placeholder.
 * Production: Google + email OTP (AUTH_* env vars). Until then, a demo
 * session can be started locally via POST /api/auth/session.
 */
export default function LoginPage() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function demoLogin() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      setStatus(
        res.ok
          ? "✅ Demo Admin login ho gaya. Dashboard par admin controls aapke session se chalenge."
          : `⚠️ ${data.message ?? "Login nahi hua."}`,
      );
    } catch {
      setStatus("⚠️ Server se connect nahi ho paya.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => undefined);
    setStatus("Logout ho gaya.");
  }

  return (
    <section className="section">
      <h2>Family Admin login 🙏</h2>
      <p className="center muted" style={{ maxWidth: 560, margin: "0 auto 24px" }}>
        Admin wahi beta/beti hai jo plan ke paise deta hai — plan, parent,
        app on/off aur call time sab Admin control karta hai. Parent ko login
        nahi karna: sirf call uthana hai ya app ka bada button dabana hai.
      </p>
      <div className="form" style={{ textAlign: "center" }}>
        <p>
          <button type="button" className="btn" style={{ width: "100%" }} disabled>
            Google se login (jald — setup pending)
          </button>
        </p>
        <p>
          <button type="button" className="btn btn-ghost" style={{ width: "100%" }} disabled>
            Email OTP se login (jald — setup pending)
          </button>
        </p>
        <p>
          <button
            type="button"
            className="btn"
            style={{ width: "100%" }}
            onClick={demoLogin}
            disabled={busy}
          >
            {busy ? "Login ho raha hai…" : "Demo Admin login (sirf local testing)"}
          </button>
        </p>
        {status && (
          <p role="status" style={{ fontFamily: "system-ui, sans-serif" }}>{status}</p>
        )}
        <p className="muted">
          <Link href="/dashboard">Family dashboard →</Link> ·{" "}
          <button
            type="button"
            onClick={logout}
            style={{ background: "none", border: 0, color: "inherit", cursor: "pointer", textDecoration: "underline", font: "inherit" }}
          >
            Logout
          </button>
        </p>
      </div>
    </section>
  );
}
