import { NextResponse } from "next/server";
import type { Role } from "@/lib/domain";
import { can, type Permission } from "@kinara/shared";

/**
 * Auth placeholder structure.
 *
 * Production plan: email/Google sign-in for the Family Admin (paying
 * child), session cookie issued by the auth provider (e.g. Auth.js /
 * Clerk / Supabase Auth — decision pending), family viewers invited by
 * the admin. Env placeholders in `.env.example`:
 *   AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET,
 *   NEXT_PUBLIC_AUTH_PROVIDER
 *
 * Until then this module defines the session shape + protected-route
 * pattern every API route uses, with a demo session for local work:
 *   POST /api/auth/session  -> sets `kinara_session` demo cookie
 * Demo auth is OFF in production unless KINARA_ALLOW_DEMO_AUTH=true.
 * Set KINARA_REQUIRE_AUTH=true to enforce sessions on admin routes.
 */

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Tenant = one family. `familyId` is the legacy name for the same id. */
  familyId?: string;
  tenantId?: string;
};

export type Session = {
  user: SessionUser;
  expiresAt: string;
  /** "demo" until a real provider is wired. */
  provider: "demo" | "google" | "email";
};

export const SESSION_COOKIE = "kinara_session";

export function demoAuthAllowed(): boolean {
  if (process.env.KINARA_ALLOW_DEMO_AUTH === "true") return true;
  return process.env.NODE_ENV !== "production";
}

export function authRequired(): boolean {
  return process.env.KINARA_REQUIRE_AUTH === "true";
}

export function demoSession(familyId?: string, role: Role = "family_admin"): Session {
  return {
    user: {
      id: role === "super_admin" ? "usr_demo_super_admin" : "usr_demo_admin",
      name: role === "super_admin" ? "Shivam (demo super admin)" : "Priya Sharma (demo)",
      email: "demo@kinara.care",
      role,
      familyId,
      tenantId: familyId,
    },
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    provider: "demo",
  };
}

/**
 * Read the session from a request.
 * TODO(real auth): verify signed JWT / provider session cookie here and
 * load the user + role from the database. Never trust a client-sent role.
 */
export function getSession(request: Request): Session | null {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`));
  if (!match) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(decodeURIComponent(match[1]), "base64url").toString("utf8"),
    ) as Session;
    if (!parsed.user?.id || !parsed.user?.role) return null;
    if (new Date(parsed.expiresAt).getTime() < Date.now()) return null;
    // Demo cookies are only honoured where demo auth is allowed.
    if (parsed.provider === "demo" && !demoAuthAllowed()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function encodeSessionCookie(session: Session): string {
  const value = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}${secure}`;
}

/**
 * Protected-route pattern for API handlers:
 *
 *   const guard = requireRole(request, ["family_admin"]);
 *   if (guard.response) return guard.response;   // 401 / 403
 *   const session = guard.session;               // may be null in demo mode
 *
 * While KINARA_REQUIRE_AUTH is unset (local/demo), requests without a
 * session pass with `authMode: "demo-open"` so the UI works end-to-end;
 * a present session is always role-checked.
 */
export function requireRole(
  request: Request,
  roles: Role[],
): { session: Session | null; authMode: "session" | "demo-open"; response?: NextResponse } {
  const session = getSession(request);
  if (!session) {
    if (authRequired()) {
      return {
        session: null,
        authMode: "demo-open",
        response: NextResponse.json(
          { message: "Please sign in — this area is for the Family Admin.", code: "unauthenticated" },
          { status: 401 },
        ),
      };
    }
    return { session: null, authMode: "demo-open" };
  }
  if (!roles.includes(session.user.role)) {
    return {
      session,
      authMode: "session",
      response: NextResponse.json(
        { message: "This action requires the Family Admin role.", code: "forbidden" },
        { status: 403 },
      ),
    };
  }
  return { session, authMode: "session" };
}

/** Permission-based guard (RBAC matrix in @kinara/shared). Same
 *  demo-open behaviour as requireRole until real auth is wired;
 *  a present session is always permission-checked. */
export function requirePermission(
  request: Request,
  permission: Permission,
): { session: Session | null; authMode: "session" | "demo-open"; response?: NextResponse } {
  const session = getSession(request);
  if (!session) {
    if (authRequired()) {
      return {
        session: null,
        authMode: "demo-open",
        response: NextResponse.json(
          { message: "Please sign in — this is a restricted area.", code: "unauthenticated" },
          { status: 401 },
        ),
      };
    }
    return { session: null, authMode: "demo-open" };
  }
  if (!can(session.user.role, permission)) {
    return {
      session,
      authMode: "session",
      response: NextResponse.json(
        { message: "You do not have permission for this action.", code: "forbidden", permission },
        { status: 403 },
      ),
    };
  }
  return { session, authMode: "session" };
}
