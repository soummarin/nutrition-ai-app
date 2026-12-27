/**
 * NutriMind AI — Structured Logging & Sentry-Ready Error Monitoring
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

interface LogPayload {
  message: string;
  context?: Record<string, unknown>;
  error?: Error | unknown;
  timestamp?: string;
}

function sanitizeContext(ctx?: Record<string, unknown>): Record<string, unknown> {
  if (!ctx) return {};
  const cleaned: Record<string, unknown> = {};
  const redactKeys = ["key", "token", "password", "secret", "authorization"];

  for (const [k, v] of Object.entries(ctx)) {
    if (redactKeys.some((r) => k.toLowerCase().includes(r))) {
      cleaned[k] = "[REDACTED]";
    } else {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

export const logger = {
  info(message: string, context?: Record<string, unknown>) {
    const entry = {
      level: "info",
      message,
      context: sanitizeContext(context),
      timestamp: new Date().toISOString(),
    };
    console.info(`[NutriMind INFO] ${message}`, entry.context);
  },

  warn(message: string, context?: Record<string, unknown>) {
    const entry = {
      level: "warn",
      message,
      context: sanitizeContext(context),
      timestamp: new Date().toISOString(),
    };
    console.warn(`[NutriMind WARN] ${message}`, entry.context);
  },

  error(message: string, err?: Error | unknown, context?: Record<string, unknown>) {
    const entry = {
      level: "error",
      message,
      error: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : err,
      context: sanitizeContext(context),
      timestamp: new Date().toISOString(),
    };
    console.error(`[NutriMind ERROR] ${message}`, entry);

    // Forward to Sentry if initialized in the browser
    if (typeof window !== "undefined" && (window as unknown as { Sentry?: { captureException: (e: unknown) => void } }).Sentry) {
      (window as unknown as { Sentry: { captureException: (e: unknown) => void } }).Sentry.captureException(err || new Error(message));
    }
  },
};

