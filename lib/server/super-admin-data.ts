import { plans } from "@/lib/plans";
import { listFamilies, listWebhookEvents } from "@/lib/store";
import { billingStatus } from "@/lib/server/billing";
import { providerStatus } from "@kinara/ai-layer";
import {
  counterSnapshot,
  flagStates,
  recentAuditEntries,
  ROLE_LABELS,
  type Role,
} from "@kinara/shared";

/**
 * Super-admin console data. Real where we have it (onboarded families
 * from the store, webhook events, audit ring, feature flags, provider
 * + billing env-presence), clearly-labelled mock rows for tenants/
 * users/usage until Postgres + real calls land. Mock rows carry
 * `mock: true` so the UI can badge them — never present mock numbers
 * as real revenue/usage to anyone.
 */

export type TenantRow = {
  id: string; name: string; parent: string; city: string;
  plan: string; status: string; channel: string; mock: boolean;
};
export type UserRow = {
  id: string; name: string; email: string; role: Role; roleLabel: string;
  tenant: string; mock: boolean;
};

const MOCK_TENANTS: TenantRow[] = [
  { id: "ten_mock_1", name: "Sharma family (demo)", parent: "Kamla Devi", city: "Lucknow", plan: "plus", status: "active", channel: "both", mock: true },
  { id: "ten_mock_2", name: "Patel family (demo)", parent: "Rameshbhai Patel", city: "Ahmedabad", plan: "basic", status: "trial", channel: "call", mock: true },
  { id: "ten_mock_3", name: "Iyer family (demo)", parent: "Meenakshi Iyer", city: "Chennai", plan: "care", status: "active", channel: "both", mock: true },
];

const MOCK_USERS: UserRow[] = [
  { id: "usr_mock_super", name: "Shivam Sharma", email: "shivam@hireonto.com", role: "super_admin", roleLabel: ROLE_LABELS.super_admin, tenant: "— platform —", mock: true },
  { id: "usr_mock_ops", name: "Care Ops (demo)", email: "ops@kinara.care", role: "ops", roleLabel: ROLE_LABELS.ops, tenant: "— platform —", mock: true },
  { id: "usr_mock_admin", name: "Priya Sharma (demo)", email: "priya@example.com", role: "family_admin", roleLabel: ROLE_LABELS.family_admin, tenant: "Sharma family (demo)", mock: true },
  { id: "usr_mock_viewer", name: "Rahul Sharma (demo)", email: "rahul@example.com", role: "family_viewer", roleLabel: ROLE_LABELS.family_viewer, tenant: "Sharma family (demo)", mock: true },
  { id: "usr_mock_parent", name: "Kamla Devi (demo)", email: "— phone only —", role: "parent", roleLabel: ROLE_LABELS.parent, tenant: "Sharma family (demo)", mock: true },
];

export async function buildSuperAdminOverview() {
  const families = await listFamilies();
  const realTenants: TenantRow[] = families.map((f) => ({
    id: f.id,
    name: `${f.adminName} family`,
    parent: f.parentName,
    city: f.parentCity,
    plan: f.planId,
    status: f.subscription?.status ?? f.status,
    channel: f.channel,
    mock: false,
  }));
  const tenants = [...realTenants, ...MOCK_TENANTS];
  const webhooks = await listWebhookEvents(20);

  return {
    generatedAt: new Date().toISOString(),
    note: "Mock rows are badged; real onboarded families, webhook events, audit entries, flags and provider status are live.",
    kpis: {
      tenantsTotal: tenants.length,
      tenantsReal: realTenants.length,
      activeOrTrial: tenants.filter((t) => ["active", "trial", "trialing"].includes(t.status)).length,
      webhookEvents: webhooks.length,
      // Mock usage until real calls are metered (UsageRecord table).
      callsThisWeekMock: 128,
      callMinutesThisWeekMock: 512,
      aiTokensThisWeekMock: 184000,
      whatsappMessagesThisWeekMock: 342,
    },
    tenants,
    users: MOCK_USERS,
    plans: plans.map((p) => ({
      id: p.id, name: p.name, usd: p.usd, inr: p.inr,
      appIncluded: p.appIncluded,
      tenants: tenants.filter((t) => t.plan === p.id).length,
    })),
    usage: [
      { metric: "Check-in calls (7d)", quantity: 128, mock: true },
      { metric: "Call minutes (7d)", quantity: 512, mock: true },
      { metric: "AI tokens (7d)", quantity: 184000, mock: true },
      { metric: "WhatsApp messages (7d)", quantity: 342, mock: true },
      { metric: "Webhook events (stored)", quantity: webhooks.length, mock: false },
    ],
    billing: billingStatus(),
    aiProviders: providerStatus(),
    featureFlags: flagStates(),
    auditLogs: recentAuditEntries(30),
    webhookEvents: webhooks,
    counters: counterSnapshot(),
    system: {
      databaseConfigured: Boolean(process.env.DATABASE_URL),
      redisConfigured: Boolean(process.env.REDIS_URL),
      authRequired: process.env.KINARA_REQUIRE_AUTH === "true",
      demoAuthAllowed: process.env.KINARA_ALLOW_DEMO_AUTH === "true" || process.env.NODE_ENV !== "production",
      nodeEnv: process.env.NODE_ENV ?? "development",
    },
  };
}
