import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));
const { withoutLimits, ExtractOutput } = await import("@/lib/ai");

describe("schema sent to the model", () => {
  it("TC-76 keeps fields, types and allowed values but drops length, range and count limits", () => {
    const wire = withoutLimits(z.toJSONSchema(ExtractOutput));
    const text = JSON.stringify(wire);
    for (const key of ["maxLength", "minLength", "maximum", "minimum", "maxItems", "minItems", "$schema"]) {
      expect(text).not.toContain(`"${key}"`);
    }
    const q = wire.properties.questions.items;
    expect(q.required).toEqual(expect.arrayContaining(["number", "text", "marks", "questionType"]));
    expect(q.properties.questionType.enum).toContain("numerical");
    expect(q.additionalProperties).toBe(false);
  });

  it("TC-77 a field named like a limit keyword is kept", () => {
    const wire = withoutLimits(
      z.toJSONSchema(z.object({ format: z.string().max(10), pattern: z.number().min(1) })),
    );
    expect(Object.keys(wire.properties)).toEqual(["format", "pattern"]);
    expect(wire.properties.format).toEqual({ type: "string" });
  });

  it("TC-78 the full limits are still enforced on the reply", () => {
    const tooLong = { summary: "x", legibility: "good", questions: [] };
    expect(ExtractOutput.safeParse(tooLong).success).toBe(false);
  });
});

const { generateText, Output, jsonSchema, NoObjectGeneratedError } = await import("ai");
const { MockLanguageModelV4 } = await import("ai/test");

describe("structured output through the AI SDK", () => {
  const schema = z.object({ title: z.string().max(5) });
  const wire = jsonSchema(withoutLimits(z.toJSONSchema(schema)), {
    validate: (value) => {
      const r = schema.safeParse(value);
      return r.success ? { success: true, value: r.data } : { success: false, error: r.error };
    },
  });
  const reply = (text) => {
    let sent;
    const model = new MockLanguageModelV4({
      doGenerate: async (options) => {
        sent = options.responseFormat;
        return {
          content: [{ type: "text", text }],
          finishReason: { unified: "stop", raw: "stop" },
          usage: {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 1, text: 1, reasoning: 0 },
          },
          warnings: [],
        };
      },
    });
    return { model, sent: () => sent };
  };

  it("TC-79 the model is sent the light schema and a valid reply is accepted", async () => {
    const { model, sent } = reply('{"title":"Hi"}');
    const { output } = await generateText({ model, prompt: "x", output: Output.object({ schema: wire }) });
    expect(output).toEqual({ title: "Hi" });
    expect(JSON.stringify(sent().schema)).not.toContain("maxLength");
  });

  it("TC-80 a reply that breaks a limit is rejected (so the stricter retry runs)", async () => {
    const { model } = reply('{"title":"Far too long"}');
    await expect(
      generateText({ model, prompt: "x", output: Output.object({ schema: wire }) }),
    ).rejects.toSatisfy((e) => NoObjectGeneratedError.isInstance(e));
  });
});
