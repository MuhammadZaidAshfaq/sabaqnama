import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { PROVIDERS, providerChain, extractTopics, modelUsed, AiError } from "@/lib/ai";

const KEYS = [
  "AI_PROVIDER",
  "NVIDIA_API_KEY",
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "GROQ_API_KEY",
  "VERCEL",
  "VERCEL_OIDC_TOKEN",
  "AI_GATEWAY_API_KEY",
];
let saved;
beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  for (const k of KEYS) delete process.env[k];
});
afterEach(() => {
  for (const k of KEYS) saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]);
  vi.restoreAllMocks();
});

const answer = (text) =>
  new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: {
        inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
        outputTokens: { total: 10, text: 10, reasoning: 0 },
      },
      warnings: [],
    }),
  });
const failing = (message = "503 service unavailable") =>
  new MockLanguageModelV4({
    doGenerate: async () => {
      throw new Error(message);
    },
  });
const TOPICS = JSON.stringify({ topics: [{ name: "Search algorithms", description: "BFS, DFS, A*" }] });

describe("AI providers: Gemini + NVIDIA", () => {
  it("auto: NVIDIA first for text, Gemini for reading papers (NVIDIA can't read images)", () => {
    process.env.NVIDIA_API_KEY = "nvapi-test";
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = "g-test";
    expect(providerChain("tag")).toEqual(["nvidia", "google"]);
    expect(providerChain("solve")).toEqual(["nvidia", "google"]);
    expect(providerChain("extract")).toEqual(["google"]);
  });

  it("a chosen provider goes first; the others stay as fallbacks", () => {
    process.env.AI_PROVIDER = "gateway";
    process.env.VERCEL = "1";
    process.env.NVIDIA_API_KEY = "nvapi-test";
    expect(providerChain("tag")).toEqual(["gateway", "nvidia"]);
    expect(providerChain("extract")).toEqual(["gateway"]);
  });

  it("explains what's missing when no provider can do the task", async () => {
    process.env.AI_PROVIDER = "auto";
    process.env.NVIDIA_API_KEY = "nvapi-test";
    expect(providerChain("extract")).toEqual([]);
    await expect(extractTopicsFor("extract")).rejects.toThrow(/Gemini key/);
  });

  it("falls back to Gemini when NVIDIA fails, and records the model that answered", async () => {
    process.env.AI_PROVIDER = "auto";
    process.env.NVIDIA_API_KEY = "nvapi-test";
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = "g-test";
    vi.spyOn(PROVIDERS.nvidia, "model").mockReturnValue(failing());
    vi.spyOn(PROVIDERS.google, "model").mockReturnValue(answer(TOPICS));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const out = await extractTopics("Week 1: search algorithms and heuristics for the AI course");
    expect(out.topics[0].name).toBe("Search algorithms");
    expect(modelUsed(out, "syllabus")).toBe("google:gemini-3.6-flash");
  });

  it("gives a friendly AiError when every provider fails", async () => {
    process.env.AI_PROVIDER = "auto";
    process.env.NVIDIA_API_KEY = "nvapi-test";
    vi.spyOn(PROVIDERS.nvidia, "model").mockReturnValue(failing());
    vi.spyOn(console, "error").mockImplementation(() => {});
    const err = await extractTopics("Week 1: search algorithms and heuristics").catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect(err.message).toMatch(/did not respond properly/);
  });

  it("says plainly when the free daily limit is used up", async () => {
    process.env.AI_PROVIDER = "auto";
    process.env.NVIDIA_API_KEY = "nvapi-test";
    vi.spyOn(PROVIDERS.nvidia, "model").mockReturnValue(failing("429 quota exceeded"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const err = await extractTopics("Week 1: search algorithms and heuristics").catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect(err.message).toMatch(/daily limit/);
  });
});

// A vision task with no Gemini/gateway configured.
async function extractTopicsFor() {
  const { extractQuestions } = await import("@/lib/ai");
  return extractQuestions([{ buffer: Buffer.from("x"), contentType: "image/png" }], {
    code: "X",
    title: "Y",
  });
}
