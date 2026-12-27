import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  AdminSettings,
  FamilyRecord,
  OnboardingInput,
  WebhookEventRecord,
} from "@/lib/domain";

/**
 * Local persistence placeholder.
 *
 * In-memory store mirrored to a JSON file (default `.data/kinara.json`,
 * override with KINARA_DATA_FILE). Good enough for local dev / pilot demos;
 * production replaces this module with Postgres (see README architecture)
 * keeping the same function signatures.
 */

type StoreShape = {
  families: FamilyRecord[];
  settings: Record<string, AdminSettings>;
  webhookEvents: WebhookEventRecord[];
};

const emptyStore = (): StoreShape => ({ families: [], settings: {}, webhookEvents: [] });

// Survive Next.js dev hot-reloads.
const globalStore = globalThis as typeof globalThis & { __kinaraStore?: StoreShape };
let loaded = false;

function dataFile(): string {
  return (
    process.env.KINARA_DATA_FILE ??
    path.join(process.cwd(), ".data", "kinara.json")
  );
}

async function load(): Promise<StoreShape> {
  if (!globalStore.__kinaraStore) globalStore.__kinaraStore = emptyStore();
  if (!loaded) {
    loaded = true;
    try {
      const raw = await fs.readFile(/*turbopackIgnore: true*/ dataFile(), "utf8");
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      globalStore.__kinaraStore = {
        families: parsed.families ?? [],
        settings: parsed.settings ?? {},
        webhookEvents: parsed.webhookEvents ?? [],
      };
    } catch {
      // No file yet (or unreadable) — start empty; first write creates it.
    }
  }
  return globalStore.__kinaraStore;
}

async function persist(store: StoreShape): Promise<void> {
  try {
    await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(dataFile()), { recursive: true });
    await fs.writeFile(/*turbopackIgnore: true*/ dataFile(), JSON.stringify(store, null, 2), "utf8");
  } catch {
    // Read-only filesystem (some serverless hosts): in-memory copy still works
    // for the life of the process. Production uses Postgres anyway.
  }
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export async function createFamily(input: OnboardingInput): Promise<FamilyRecord> {
  const store = await load();
  const now = new Date();
  const record: FamilyRecord = {
    ...input,
    id: newId("fam"),
    createdAt: now.toISOString(),
    status: "trial",
    trialEndsAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
  store.families.push(record);
  store.settings[record.id] = defaultSettings(record);
  await persist(store);
  return record;
}

export async function listFamilies(): Promise<FamilyRecord[]> {
  return (await load()).families;
}

export async function getFamily(id?: string): Promise<FamilyRecord | undefined> {
  const store = await load();
  if (id) return store.families.find((f) => f.id === id);
  return store.families[store.families.length - 1];
}

export function defaultSettings(family: FamilyRecord): AdminSettings {
  return {
    familyId: family.id,
    planId: family.planId,
    appEnabled: family.planId !== "basic" && family.channel !== "call",
    callBackupEnabled: family.channel !== "app",
    callTime: family.callTime,
    eveningCallTime: family.eveningCallTime,
    frequency: family.frequency,
    updatedAt: new Date().toISOString(),
  };
}

export const DEMO_FAMILY_ID = "fam_demo";

export function demoSettings(): AdminSettings {
  return {
    familyId: DEMO_FAMILY_ID,
    planId: "plus",
    appEnabled: true,
    callBackupEnabled: true,
    callTime: "09:00",
    eveningCallTime: "19:00",
    frequency: "daily2",
    updatedAt: new Date().toISOString(),
  };
}

export async function getSettings(familyId: string): Promise<AdminSettings> {
  const store = await load();
  if (store.settings[familyId]) return store.settings[familyId];
  const family = store.families.find((f) => f.id === familyId);
  if (family) return defaultSettings(family);
  return demoSettings();
}

export async function saveSettings(settings: AdminSettings): Promise<AdminSettings> {
  const store = await load();
  const saved = { ...settings, updatedAt: new Date().toISOString() };
  store.settings[saved.familyId] = saved;
  const family = store.families.find((f) => f.id === saved.familyId);
  if (family) {
    family.planId = saved.planId;
    family.callTime = saved.callTime;
    family.eveningCallTime = saved.eveningCallTime;
    family.frequency = saved.frequency;
  }
  await persist(store);
  return saved;
}

/**
 * Record a webhook delivery with idempotency: if the same
 * (gateway, externalEventId) was already processed, returns the
 * existing record with `duplicate: true` and the caller must NOT
 * re-apply billing changes. Production enforces this with the unique
 * constraint in prisma/schema.prisma (WebhookEvent).
 */
export async function recordWebhookEvent(
  event: Omit<WebhookEventRecord, "id" | "receivedAt">,
): Promise<WebhookEventRecord & { duplicate: boolean }> {
  const store = await load();
  if (event.externalEventId) {
    const existing = store.webhookEvents.find(
      (e) => e.gateway === event.gateway && e.externalEventId === event.externalEventId,
    );
    if (existing) return { ...existing, duplicate: true };
  }
  const record: WebhookEventRecord = {
    ...event,
    id: newId("evt"),
    receivedAt: new Date().toISOString(),
  };
  store.webhookEvents.push(record);
  await persist(store);
  return { ...record, duplicate: false };
}

export async function listWebhookEvents(limit = 50): Promise<WebhookEventRecord[]> {
  const store = await load();
  return [...store.webhookEvents].slice(-limit).reverse();
}

/** Apply a gateway subscription status to a family, if we can match one. */
export async function applySubscriptionStatus(
  gateway: "stripe" | "razorpay",
  externalId: string | undefined,
  status: string,
  options: { allowLatestFallback?: boolean } = {},
): Promise<FamilyRecord | undefined> {
  const store = await load();
  const family =
    store.families.find((f) => f.subscription?.externalId === externalId) ??
    // Local placeholder mode only: attach to the latest family so the
    // end-to-end flow is testable without real gateway IDs.
    (options.allowLatestFallback
      ? store.families[store.families.length - 1]
      : undefined);
  if (!family) return undefined;
  family.subscription = {
    gateway,
    status,
    externalId: externalId ?? family.subscription?.externalId,
    updatedAt: new Date().toISOString(),
  };
  if (status === "active" || status === "trialing") family.status = "active";
  if (status === "canceled" || status === "cancelled") family.status = "cancelled";
  if (status === "paused") family.status = "paused";
  await persist(store);
  return family;
}
