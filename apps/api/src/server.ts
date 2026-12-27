/**
 * Kinara Care backend API — standalone service skeleton.
 *
 * NOT deployed yet: the live backend is the Next.js API routes in the
 * web app (app/api/*), which share this contract (../openapi.yaml).
 * Extract to this service when the voice worker / call volume needs
 * independent scaling; move routes one by one behind the same paths.
 * Dependency-free on purpose (node:http) so the skeleton runs anywhere.
 */
import { createServer } from "node:http";

const port = Number(process.env.API_PORT ?? 4000);

const ROUTES = [
  "GET /health",
  "POST /onboarding",
  "GET /dashboard",
  "POST /admin/settings",
  "GET /schedule",
  "POST /ai/check-in",
  "GET /super-admin/overview",
  "POST /checkout",
  "POST /webhooks/stripe",
  "POST /webhooks/razorpay",
];

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  res.setHeader("Content-Type", "application/json");
  if (url.pathname === "/health") {
    res.end(
      JSON.stringify({
        service: "kinara-api",
        status: "ok",
        mode: "skeleton — live API runs as Next.js routes in the web app",
        databaseConfigured: Boolean(process.env.DATABASE_URL),
        redisConfigured: Boolean(process.env.REDIS_URL),
      }),
    );
    return;
  }
  if (url.pathname === "/") {
    res.end(JSON.stringify({ service: "kinara-api", routes: ROUTES }));
    return;
  }
  res.statusCode = 404;
  res.end(JSON.stringify({ message: "Route nahi mila.", code: "not_found" }));
});

server.listen(port, () => {
  console.log(JSON.stringify({ level: "info", service: "kinara-api", event: "listening", port }));
});
