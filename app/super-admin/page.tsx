"use client";

import { useEffect, useState } from "react";

/**
 * Super Admin console (/super-admin) — platform view for Shivam/ops:
 * tenants (families), users & roles, plans, usage, billing/provider
 * status, feature flags, audit logs, webhook events.
 * Data: GET /api/super-admin/overview (permission platform:tenants:read;
 * demo-open locally, 403 for signed-in family roles). Mock rows are
 * badged "mock" — real onboarded families/audit/flags are live.
 * Flag toggles here are UI-only until the FeatureFlag table lands;
 * production toggles go through env FLAG_<KEY> or the DB.
 */

type Overview = {
  generatedAt: string;
  note: string;
  authMode: string;
  kpis: Record<string, number>;
  tenants: { id: string; name: string; parent: string; city: string; plan: string; status: string; channel: string; mock: boolean }[];
  users: { id: string; name: string; email: string; roleLabel: string; tenant: string; mock: boolean }[];
  plans: { id: string; name: string; usd: number; inr: number; appIncluded: boolean; tenants: number }[];
  usage: { metric: string; quantity: number; mock: boolean }[];
  billing: Record<string, { configured: boolean; missing: string[] }>;
  aiProviders: Record<string, { provider: string; configured: boolean }>;
  featureFlags: { key: string; label: string; description: string; enabled: boolean; source: string }[];
  auditLogs: { id: string; at: string; actorId: string; actorRole: string; action: string; tenantId?: string; detail?: string }[];
  webhookEvents: { id: string; gateway: string; type: string; signatureVerified: boolean; receivedAt: string; payloadSummary: string }[];
  system: Record<string, unknown>;
};

function Badge({ children, tone = "peach" }: { children: React.ReactNode; tone?: "peach" | "green" | "red" }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export default function SuperAdminPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [flagOverrides, setFlagOverrides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/super-admin/overview")
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.message ?? `HTTP ${res.status}`);
        setData(json as Overview);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) {
    return (
      <section className="section">
        <h2>Super Admin console</h2>
        <p className="notice">⚠️ {error} — Super Admin / Ops sign-in required.</p>
      </section>
    );
  }
  if (!data) {
    return (
      <section className="section">
        <h2>Super Admin console</h2>
        <p className="center muted">Loading…</p>
      </section>
    );
  }

  const kpiCards: [string, number][] = [
    ["Tenants (families)", data.kpis.tenantsTotal],
    ["Real onboarded", data.kpis.tenantsReal],
    ["Active / trial", data.kpis.activeOrTrial],
    ["Calls 7d (mock)", data.kpis.callsThisWeekMock],
    ["Call minutes 7d (mock)", data.kpis.callMinutesThisWeekMock],
    ["Webhook events", data.kpis.webhookEvents],
  ];

  return (
    <section className="section admin-console">
      <div className="dash-head">
        <h2>🛡️ Super Admin console</h2>
        <Badge tone={data.authMode === "session" ? "green" : "peach"}>
          auth: {data.authMode}
        </Badge>
      </div>
      <p className="muted" style={{ fontFamily: "system-ui, sans-serif" }}>
        {data.note} Generated {new Date(data.generatedAt).toLocaleString("en-IN")}.
      </p>

      <div className="grid">
        {kpiCards.map(([label, value]) => (
          <div className="tile" key={label}>
            <div className="price" style={{ fontSize: "2rem" }}>{value.toLocaleString("en-IN")}</div>
            <div className="muted">{label}</div>
          </div>
        ))}
      </div>

      <h3 className="admin-h">Tenants / families</h3>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Family</th><th>Parent</th><th>City</th><th>Plan</th><th>Status</th><th>Channel</th><th /></tr></thead>
          <tbody>
            {data.tenants.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td><td>{t.parent}</td><td>{t.city}</td>
                <td>{t.plan}</td>
                <td><Badge tone={t.status === "active" ? "green" : "peach"}>{t.status}</Badge></td>
                <td>{t.channel}</td>
                <td>{t.mock ? <Badge>mock</Badge> : <Badge tone="green">real</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="admin-h">Users &amp; roles</h3>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Tenant</th><th /></tr></thead>
          <tbody>
            {data.users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td><td>{u.email}</td><td>{u.roleLabel}</td><td>{u.tenant}</td>
                <td>{u.mock ? <Badge>mock</Badge> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="admin-h">Plans &amp; billing</h3>
      <div className="grid">
        {data.plans.map((p) => (
          <div className="tile" key={p.id}>
            <strong>{p.name}</strong>
            <div className="muted">${p.usd}/mo · ₹{p.inr.toLocaleString("en-IN")}/mo · app {p.appIncluded ? "included" : "not included"}</div>
            <div>{p.tenants} tenant(s)</div>
          </div>
        ))}
      </div>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Gateway</th><th>Configured</th><th>Missing env (names only)</th></tr></thead>
          <tbody>
            {Object.entries(data.billing).map(([gateway, s]) => (
              <tr key={gateway}>
                <td>{gateway}</td>
                <td>{s.configured ? <Badge tone="green">yes</Badge> : <Badge tone="red">pending</Badge>}</td>
                <td>{s.missing.length ? s.missing.join(", ") : "—"}</td>
              </tr>
            ))}
            {Object.entries(data.aiProviders).map(([kind, s]) => (
              <tr key={kind}>
                <td>AI {kind.toUpperCase()}</td>
                <td>{s.configured ? <Badge tone="green">{s.provider}</Badge> : <Badge>mock</Badge>}</td>
                <td>{s.configured ? "—" : `${kind.toUpperCase()}_API_KEY pending (secure entry)`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="admin-h">Usage</h3>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Metric</th><th>Quantity</th><th /></tr></thead>
          <tbody>
            {data.usage.map((u) => (
              <tr key={u.metric}>
                <td>{u.metric}</td><td>{u.quantity.toLocaleString("en-IN")}</td>
                <td>{u.mock ? <Badge>mock</Badge> : <Badge tone="green">real</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="admin-h">Feature flags</h3>
      <p className="muted" style={{ fontFamily: "system-ui, sans-serif" }}>
        Toggles are UI-only for now (preview). In production, <code>FLAG_&lt;KEY&gt;</code> env
        ya FeatureFlag table se badlega.
      </p>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Flag</th><th>Description</th><th>Source</th><th>Enabled</th></tr></thead>
          <tbody>
            {data.featureFlags.map((f) => {
              const enabled = flagOverrides[f.key] ?? f.enabled;
              return (
                <tr key={f.key}>
                  <td><strong>{f.label}</strong><br /><code>{f.key}</code></td>
                  <td>{f.description}</td>
                  <td>{f.source}</td>
                  <td>
                    <button
                      type="button"
                      className={`pill ${enabled ? "pill-green" : "pill-peach"}`}
                      style={{ border: 0, cursor: "pointer" }}
                      onClick={() => setFlagOverrides((o) => ({ ...o, [f.key]: !enabled }))}
                    >
                      {enabled ? "ON" : "OFF"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h3 className="admin-h">Audit logs (latest)</h3>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Tenant</th><th>Detail</th></tr></thead>
          <tbody>
            {data.auditLogs.length === 0 && (
              <tr><td colSpan={5} className="muted">No audit entries yet — they will appear here as the console and API are used.</td></tr>
            )}
            {data.auditLogs.map((a) => (
              <tr key={a.id}>
                <td>{new Date(a.at).toLocaleTimeString("en-IN")}</td>
                <td>{a.actorId} ({a.actorRole})</td>
                <td><code>{a.action}</code></td>
                <td>{a.tenantId ?? "—"}</td>
                <td>{a.detail ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="admin-h">Webhook events</h3>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Gateway</th><th>Type</th><th>Verified</th><th>Summary</th><th>Received</th></tr></thead>
          <tbody>
            {data.webhookEvents.length === 0 && (
              <tr><td colSpan={5} className="muted">No webhook events yet (gateway accounts pending).</td></tr>
            )}
            {data.webhookEvents.map((w) => (
              <tr key={w.id}>
                <td>{w.gateway}</td><td><code>{w.type}</code></td>
                <td>{w.signatureVerified ? <Badge tone="green">yes</Badge> : <Badge>placeholder</Badge>}</td>
                <td>{w.payloadSummary}</td>
                <td>{new Date(w.receivedAt).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="admin-h">System</h3>
      <div className="table-wrap">
        <table className="admin-table">
          <tbody>
            {Object.entries(data.system).map(([k, v]) => (
              <tr key={k}><td><code>{k}</code></td><td>{String(v)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
