import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

// Per-request record of the model calls made, so ai_usage can store which model answered and
// how long it took (shown on the public /status page) without threading results through every route.
const store = new AsyncLocalStorage();

export function withAiTrace(fn) {
  return store.run({ calls: [] }, fn);
}

/** Called by the AI layer after each successful model call. */
export function traceAiCall(model, ms) {
  store.getStore()?.calls.push({ model, ms });
}

/** Takes the calls made since the last usage record: { model, ms } (ms summed), or {}. */
export function takeAiCalls() {
  const s = store.getStore();
  if (!s || s.calls.length === 0) return {};
  const calls = s.calls.splice(0);
  return {
    model: [...new Set(calls.map((c) => c.model))].join(", ").slice(0, 200),
    ms: calls.reduce((sum, c) => sum + c.ms, 0),
  };
}
