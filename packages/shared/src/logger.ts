/**
 * Observability: structured JSON logging + in-memory counters.
 *
 * - One JSON line per event: {ts, level, service, event, requestId,
 *   tenantId?, ...fields} — parseable by Vercel/CloudWatch/Loki alike.
 * - Secret-shaped keys are redacted before printing, always.
 * - `newRequestId()` + `logger.child({requestId, tenantId})` give every
 *   API route a traceable context; return the id in `x-request-id`.
 * - Counters are process-local (per-instance) — good for /api/health
 *   smoke visibility; production metrics go to the host/APM via
 *   SENTRY_DSN / OTEL_EXPORTER_OTLP_ENDPOINT placeholders in .env.example.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const SECRET_KEY = /(key|secret|token|password|authorization|cookie|otp|pin)/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = SECRET_KEY.test(k) ? "[redacted]" : redact(v, depth + 1);
  }
  return out;
}

export function newRequestId(): string {
  return `req_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

type Fields = Record<string, unknown>;

export class Logger {
  constructor(
    private readonly service: string,
    private readonly base: Fields = {},
  ) {}

  child(fields: Fields): Logger {
    return new Logger(this.service, { ...this.base, ...fields });
  }

  private emit(level: LogLevel, event: string, fields?: Fields) {
    const line = {
      ts: new Date().toISOString(),
      level,
      service: this.service,
      event,
      ...(redact({ ...this.base, ...fields }) as Fields),
    };
    const text = JSON.stringify(line);
    if (level === "error") console.error(text);
    else if (level === "warn") console.warn(text);
    else console.log(text);
  }

  debug(event: string, fields?: Fields) { this.emit("debug", event, fields); }
  info(event: string, fields?: Fields) { this.emit("info", event, fields); }
  warn(event: string, fields?: Fields) { this.emit("warn", event, fields); }
  error(event: string, fields?: Fields) { this.emit("error", event, fields); }
}

export const logger = new Logger(process.env.SERVICE_NAME ?? "kinara-web");

/* ---------------- counters (process-local) ---------------- */

const counters = new Map<string, number>();

export function incrementCounter(name: string, by = 1): number {
  const next = (counters.get(name) ?? 0) + by;
  counters.set(name, next);
  return next;
}

export function counterSnapshot(): Record<string, number> {
  return Object.fromEntries([...counters.entries()].sort());
}
