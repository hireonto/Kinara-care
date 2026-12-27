import { NextResponse } from "next/server";
import {
  demoAuthAllowed,
  demoSession,
  encodeSessionCookie,
  getSession,
  SESSION_COOKIE,
} from "@/lib/auth";

/**
 * Auth placeholder endpoints.
 * GET    -> current session (or 401)
 * POST   -> demo Family Admin login (local only; production needs a real
 *           provider — Google/email — see lib/auth.ts TODO)
 * DELETE -> logout
 */
export async function GET(request: Request) {
  const session = getSession(request);
  if (!session) {
    return NextResponse.json({ message: "You are not signed in.", code: "unauthenticated" }, { status: 401 });
  }
  return NextResponse.json({ session });
}

export async function POST(request: Request) {
  if (!demoAuthAllowed()) {
    return NextResponse.json(
      { message: "Demo sign-in is disabled. Real sign-in (Google/email) setup is pending." },
      { status: 501 },
    );
  }
  const body = (await request.json().catch(() => ({}))) as { familyId?: string };
  const session = demoSession(body.familyId);
  const response = NextResponse.json({
    message: "Demo Family Admin sign-in complete (local testing only).",
    session,
  });
  response.headers.set("Set-Cookie", encodeSessionCookie(session));
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ message: "You have been signed out." });
  response.headers.set(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  );
  return response;
}
