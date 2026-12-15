import { route, json } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { assertCredits, recordUsage } from "@/lib/limits";
import { tagQuestions, modelUsed } from "@/lib/ai";
import { PROMPT_VERSION } from "@/lib/prompts";
import set from "@/evals/tagging-set.json";

export const maxDuration = 60;

/** Runs the fixed topic-tagging evaluation set on the live AI provider (guide §12.5). Costs 1 credit. */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  await assertCredits(user.id, "retag");
  const codeOf = new Map(set.topics.map((t, i) => [t.key, `T${i + 1}`]));
  const keyOf = new Map(set.topics.map((t, i) => [`T${i + 1}`, t.key]));
  const started = Date.now();
  let result;
  try {
    result = await tagQuestions({
      course: set.course,
      topics: set.topics.map((t) => ({ code: codeOf.get(t.key), name: t.name, description: t.description })),
      questions: set.questions.map((q, i) => ({
        index: i + 1,
        number: `E${i + 1}`,
        text: q.text,
        marks: q.marks,
      })),
      corrections: [],
    });
  } catch (err) {
    await recordUsage(user.id, "retag", false);
    throw err;
  }
  await recordUsage(user.id, "retag", true);
  const byIndex = new Map(result.tags.map((t) => [t.index, t]));
  const rows = set.questions.map((q, i) => {
    const tag = byIndex.get(i + 1);
    const got = tag ? (keyOf.get(tag.topic) ?? "NONE") : "MISSING";
    return {
      n: i + 1,
      question: q.text,
      expected: q.expected,
      got,
      confidence: tag?.confidence ?? null,
      ok: got === q.expected,
    };
  });
  const correct = rows.filter((r) => r.ok).length;
  return json({
    model: modelUsed(result, "tag"),
    promptVersion: PROMPT_VERSION,
    ms: Date.now() - started,
    correct,
    total: rows.length,
    accuracy: Math.round((1000 * correct) / rows.length) / 10,
    rows,
  });
});
