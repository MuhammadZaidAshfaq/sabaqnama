import { describe, it, expect } from "vitest";
import { summarizeStatus } from "@/lib/status";

describe("summarizeStatus", () => {
  it("aggregates success rate and response times per provider", () => {
    const s = summarizeStatus([
      { ok: true, model: "groq:openai/gpt-oss-120b", ms: 2000 },
      { ok: true, model: "groq:openai/gpt-oss-120b", ms: 4000 },
      { ok: true, model: "google:gemini-3.5-flash, groq:openai/gpt-oss-120b", ms: 9000 },
      { ok: false, model: null, ms: null },
    ]);
    expect(s).toMatchObject({ calls: 4, successRate: 75, medianMs: 4000, p90Ms: 9000 });
    expect(s.providers).toEqual([
      { name: "groq", calls: 3, medianMs: 4000 },
      { name: "google", calls: 1, medianMs: 9000 },
    ]);
  });

  it("is empty-safe", () => {
    expect(summarizeStatus([])).toMatchObject({ calls: 0, successRate: null, medianMs: null, providers: [] });
  });
});
