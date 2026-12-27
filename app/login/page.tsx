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
          ? "✅ Demo Admin sign-in complete. Admin controls on the dashboard will use your session."
          : `⚠️ ${data.message ?? "Sign-in failed."}`,
      );
    } catch {
      setStatus("⚠️ We could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => undefined);
    setStatus("You have been signed out.");
  }

  return (
    <section className="section">
      <h2>Family Admin sign-in</h2>
      <p className="center muted" style={{ maxWidth: 560, margin: "0 auto 24px" }}>
        The Admin is the son or daughter who pays for the plan — they control the plan, parent details, app on/off, and call times. Your parent never needs to sign in: they simply answer the call or tap one large button in the app.
      </p>
      <div className="form" style={{ textAlign: "center" }}>
        <p>
          <button type="button" className="btn" style={{ width: "100%" }} disabled>
            Continue with Google (coming soon)
          </button>
        </p>
        <p>
          <button type="button" className="btn btn-ghost" style={{ width: "100%" }} disabled>
            Sign in with email code (coming soon)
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
            {busy ? "Signing in…" : "Demo Admin sign-in (local testing only)"}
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
            Sign out
          </button>
        </p>
      </div>
    </section>
  );
}
