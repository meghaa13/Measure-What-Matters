// PostHog Logs (OpenTelemetry) for server-side route handlers.
// A dedicated logger: only lines emitted through `log()` leave the app. Existing console output and loggers are untouched.
// No token = no-op. The logger comes from this LoggerProvider (not the global OTel API), and nothing here waits on delivery.
import { SeverityNumber } from "@opentelemetry/api-logs";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";

const PH_TOKEN = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const PH_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;
if (!PH_TOKEN && process.env.NODE_ENV !== "production") console.warn("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured");
if (PH_TOKEN && !PH_HOST && process.env.NODE_ENV !== "production") console.warn("NEXT_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_HOST is configured");

const SERVICE = "measure-what-matters";

export const loggerProvider = PH_TOKEN && PH_HOST
  ? new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": SERVICE }),
      processors: [
        new BatchLogRecordProcessor(
          new OTLPLogExporter({
            url: `${PH_HOST.replace(/\/$/, "")}/i/v1/logs`,
            headers: { Authorization: `Bearer ${PH_TOKEN}`, "Content-Type": "application/json" },
            timeoutMillis: 3000,
          }),
        ),
      ],
    })
  : null;

const logger = loggerProvider ? loggerProvider.getLogger(SERVICE) : null;

const LEVELS = { info: SeverityNumber.INFO, warn: SeverityNumber.WARN, error: SeverityNumber.ERROR };

// log("info", "message", { key: "value" }): attributes must be non-sensitive (no secrets, request bodies or user data).
export function log(level, body, attributes = {}) {
  try {
    logger?.emit({ body, severityNumber: LEVELS[level] ?? SeverityNumber.INFO, severityText: level.toUpperCase(), attributes });
  } catch { /* logging must never affect the request */ }
}

// Route handlers are torn down per invocation, so flush after the response (`after(flushLogs)`).
export async function flushLogs() {
  try { await loggerProvider?.forceFlush(); } catch { /* ignore */ }
}
