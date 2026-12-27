"use client";

import { useEffect, useState } from "react";
import type { AdminSettings, Frequency, PlanId } from "@/lib/domain";
import { plans } from "@/lib/plans";

const STORAGE_KEY = "kinara-admin-settings";

/**
 * Family Admin controls (paying child only): plan, app on/off, normal
 * call backup, call times. Persists to localStorage immediately and
 * syncs to POST /api/admin/settings. Basic ($49/₹999) forces the app
 * off — normal phone call only; Plus/Care include the Tovia app.
 */
export default function AdminControls({ initial }: { initial: AdminSettings }) {
  const [settings, setSettings] = useState<AdminSettings>(initial);
  const [status, setStatus] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // Restore the admin's last choices on this device, then refresh from API
  // (server copy wins). Async so first paint matches SSR markup.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw && !cancelled) {
          // Pin familyId to this dashboard's family — a stale local copy
          // from another family must not redirect saves.
          setSettings((s) => ({
            ...s,
            ...(JSON.parse(raw) as AdminSettings),
            familyId: initial.familyId,
          }));
        }
      } catch {
        // Corrupt local copy — server settings win.
      }
      try {
        const res = await fetch(
          `/api/admin/settings?familyId=${encodeURIComponent(initial.familyId)}`,
        );
        const data = res.ok ? await res.json() : null;
        if (data?.settings && !cancelled) setSettings(data.settings as AdminSettings);
      } catch {
        // Offline — localStorage copy stays in effect.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(next: AdminSettings) {
    const normalised: AdminSettings = {
      ...next,
      familyId: initial.familyId,
      appEnabled: next.planId === "basic" ? false : next.appEnabled,
      callBackupEnabled: next.planId === "basic" ? true : next.callBackupEnabled,
    };
    setSettings(normalised);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalised));
    } catch {
      // Private mode etc. — API copy still saves.
    }
    setSaving(true);
    setStatus("Saving…");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalised),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        settings?: AdminSettings;
      };
      if (!res.ok) throw new Error(data.message ?? "Could not save.");
      if (data.settings) setSettings(data.settings);
      setStatus(`✅ ${data.message ?? "Settings saved."}`);
    } catch (err) {
      setStatus(
        `⚠️ ${err instanceof Error ? err.message : "Could not save."} (saved on this device; sync pending)`,
      );
    } finally {
      setSaving(false);
    }
  }

  const plan = plans.find((p) => p.id === settings.planId) ?? plans[0];

  return (
    <article className="tile">
      <h3>⚙️ Admin controls (only you — the paying son or daughter)</h3>

      <label className="field">
        Plan
        <select
          value={settings.planId}
          disabled={saving}
          onChange={(e) => {
            const planId = e.target.value as PlanId;
            void save({
              ...settings,
              planId,
              appEnabled:
                planId === "basic"
                  ? false
                  : settings.planId === "basic"
                    ? true // upgrading from Basic: app turns on
                    : settings.appEnabled,
              frequency:
                planId === "basic" && settings.frequency === "daily2"
                  ? "daily1"
                  : settings.frequency,
            });
          }}
        >
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — ${p.usd} / ₹{p.inr.toLocaleString("en-IN")}
              {p.appIncluded ? " · app included" : " · phone call"}
            </option>
          ))}
        </select>
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={settings.appEnabled}
          disabled={saving || settings.planId === "basic"}
          onChange={(e) => void save({ ...settings, appEnabled: e.target.checked })}
        />
        <span>
          📱 Mobile app (Tovia) {settings.appEnabled ? "on ✓" : "off"}
          {settings.planId === "basic" && " — not included in Basic; phone calls only"}
        </span>
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={settings.callBackupEnabled}
          disabled={saving || settings.planId === "basic"}
          onChange={(e) =>
            void save({ ...settings, callBackupEnabled: e.target.checked })
          }
        />
        <span>📞 Phone call backup {settings.callBackupEnabled ? "on ✓" : "off"}</span>
      </label>

      <div className="two">
        <label className="field">
          Morning call time
          <input
            type="time"
            value={settings.callTime}
            disabled={saving}
            onChange={(e) => setSettings({ ...settings, callTime: e.target.value })}
            onBlur={() => void save(settings)}
          />
        </label>
        <label className="field">
          Evening call time
          <input
            type="time"
            value={settings.eveningCallTime ?? "19:00"}
            disabled={saving || settings.frequency !== "daily2"}
            onChange={(e) =>
              setSettings({ ...settings, eveningCallTime: e.target.value })
            }
            onBlur={() => void save(settings)}
          />
        </label>
      </div>

      <label className="field">
        How often?
        <select
          value={settings.frequency}
          disabled={saving}
          onChange={(e) =>
            void save({ ...settings, frequency: e.target.value as Frequency })
          }
        >
          <option value="daily1">Once a day</option>
          <option value="daily2" disabled={settings.planId === "basic"}>
            Twice a day — morning + evening (Plus/Care)
          </option>
          <option value="weekdays">Weekdays only</option>
        </select>
      </label>

      <p className="muted">
        Current plan: <strong>{plan.name}</strong> ·{" "}
        {settings.appEnabled ? "📱 App + call" : "📞 Phone call"} · calls at{" "}
        {settings.callTime}
        {settings.frequency === "daily2" && ` + ${settings.eveningCallTime ?? "19:00"}`}
      </p>
      {status && (
        <p className="muted" role="status" style={{ fontFamily: "system-ui, sans-serif" }}>
          {status}
        </p>
      )}
    </article>
  );
}
