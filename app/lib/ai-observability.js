// PostHog AI Observability for the server-side Claude calls.
// The calls use Anthropic's beta Messages API, which PostHog's Anthropic wrapper doesn't cover, so each one is
// captured by hand as an $ai_generation event. No token = no capture, and the call itself is never affected.
import { PostHog } from "posthog-node";

const PH_TOKEN = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
if (!PH_TOKEN && process.env.NODE_ENV !== "production") console.warn("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured");
// Route handlers are short-lived, so send each event right away with a short timeout and no retries.
const posthog = PH_TOKEN ? new PostHog(PH_TOKEN, { host: process.env.NEXT_PUBLIC_POSTHOG_HOST, privacyMode: false, flushAt: 1, flushInterval: 0, requestTimeout: 2000, fetchRetryCount: 0 }) : null;

// $ai_session_id / distinct ids accept only these characters.
export const safeId = (v) => (typeof v === "string" && /^[\w\-~.@()!':|]{1,100}$/.test(v) ? v : null);
const textOf = (res) => res.content.filter((b) => b.type === "text").map((b) => b.text).join("");

// Runs `run()` (the existing Claude call) and captures it as $ai_generation.
// ctx = { traceId, sessionId, distinctId }: one trace per request, one session per citation check.
// With no distinctId the event is anonymous (no person profile).
export async function captureGeneration(ctx, name, params, run) {
  const start = Date.now();
  let res, err;
  try { res = await run(); } catch (e) { err = e; }
  try {
    if (posthog) {
      const u = res?.usage || {};
      posthog.captureAi({
        distinctId: ctx.distinctId || crypto.randomUUID(),
        event: "$ai_generation",
        properties: {
          $ai_trace_id: ctx.traceId,
          $ai_session_id: ctx.sessionId ?? null,
          $ai_span_name: name,
          $ai_model: res?.model || params.model,
          $ai_provider: "anthropic",
          // Privacy: to keep prompts and replies out of PostHog, drop $ai_input and $ai_output_choices below.
          $ai_input: [...(params.system ? [{ role: "system", content: params.system }] : []), ...params.messages],
          $ai_output_choices: res ? [{ role: "assistant", content: textOf(res) }] : undefined,
          $ai_input_tokens: u.input_tokens,
          $ai_output_tokens: u.output_tokens,
          $ai_cache_read_input_tokens: u.cache_read_input_tokens,
          $ai_cache_creation_input_tokens: u.cache_creation_input_tokens,
          $ai_web_search_count: u.server_tool_use?.web_search_requests,
          $ai_stop_reason: res?.stop_reason,
          $ai_max_tokens: params.max_tokens,
          $ai_latency: (Date.now() - start) / 1000,
          $ai_http_status: err?.status,
          $ai_is_error: !!err,
          $ai_error: err ? String(err.message || err) : undefined,
          ...(ctx.distinctId ? {} : { $process_person_profile: false }),
        },
      });
      await posthog.flush().catch(() => {});
    }
  } catch { /* analytics must never affect the call */ }
  if (err) throw err;
  return res;
}
