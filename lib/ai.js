import "server-only";
import { z } from "zod";
import {
  generateText,
  streamText,
  Output,
  NoObjectGeneratedError,
  gateway,
  wrapLanguageModel,
  extractReasoningMiddleware,
  jsonSchema,
} from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createGoogle } from "@ai-sdk/google";
import { QUESTION_TYPES } from "@/lib/validators";
import {
  SYLLABUS_PROMPT,
  DRAFT_SYLLABUS_PROMPT,
  EXTRACT_PROMPT,
  CHECK_PAPER_PROMPT,
  TAG_PROMPT,
  PRACTICE_PROMPT,
  MOCK_PROMPT,
  GUIDES_PROMPT,
  gradePrompt,
  gradeMockPrompt,
  solvePrompt,
  READ_ANSWER_PROMPT,
} from "@/lib/prompts";
import { mockTask } from "@/lib/ai-mock";
import { tidyModelText } from "@/lib/math-text";
import { traceAiCall } from "@/lib/ai-trace";

// ALL provider-specific code lives in this file (guide §12.3): see PROVIDERS below.
// AI_PROVIDER=mock gives deterministic answers for tests.

export class AiError extends Error {
  constructor(message, cause) {
    super(message);
    this.cause = cause;
  }
}

/* ---------- Providers ----------
 * Two AI providers, each used for what it does best, with automatic fallback:
 *  - Google Gemini (GOOGLE_GENERATIVE_AI_API_KEY): reads photos and PDFs (paper extraction) and
 *    can do every text task.
 *  - NVIDIA NIM (NVIDIA_API_KEY, OpenAI-compatible API at integrate.api.nvidia.com): text tasks —
 *    syllabus topics, tagging, practice and mock questions, marking and the tutor.
 *  - Vercel AI Gateway (AI_PROVIDER=gateway): Gemini through Vercel, no key stored.
 * AI_PROVIDER picks the first choice ("auto" by default: NVIDIA for text when configured, Gemini
 * for images). If the first provider fails (outage, quota, invalid output twice), the task is
 * retried once on the next configured provider, and the model that actually answered is recorded.
 */
const VISION_TASKS = new Set(["extract", "checkPaper", "readAnswer"]);

export const PROVIDERS = {
  google: {
    vision: true,
    configured: () => Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
    modelId: () => process.env.GEMINI_MODEL || "gemini-3.6-flash",
    model: (id) => createGoogle({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY })(id),
  },
  nvidia: {
    vision: false,
    configured: () => Boolean(process.env.NVIDIA_API_KEY),
    modelId: () => process.env.NVIDIA_MODEL || "nvidia/llama-3.3-nemotron-super-49b-v1.5",
    // Reasoning models think inside <think>…</think>; keep only the final answer.
    model: (id) =>
      wrapLanguageModel({
        model: createOpenAICompatible({
          name: "nvidia",
          baseURL: "https://integrate.api.nvidia.com/v1",
          apiKey: process.env.NVIDIA_API_KEY,
        })(id),
        middleware: extractReasoningMiddleware({ tagName: "think" }),
      }),
  },
  // Groq: free tier, very fast, no phone number needed (console.groq.com). Text tasks only.
  groq: {
    vision: false,
    configured: () => Boolean(process.env.GROQ_API_KEY),
    modelId: () => process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    model: (id) =>
      createOpenAICompatible({
        name: "groq",
        baseURL: "https://api.groq.com/openai/v1",
        apiKey: process.env.GROQ_API_KEY,
        // GPT-OSS on Groq supports strict JSON-schema output (constrained decoding).
        supportsStructuredOutputs: true,
      })(id),
  },
  gateway: {
    vision: true,
    configured: () =>
      Boolean(process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL),
    modelId: () => process.env.AI_MODEL || "google/gemini-3.6-flash",
    model: (id) => gateway(id),
  },
};

export function aiProvider() {
  const p = process.env.AI_PROVIDER;
  return p === "mock" || PROVIDERS[p] ? p : "auto";
}

/** Providers to try for a task, best first, limited to those that are configured. */
export function providerChain(task) {
  const provider = aiProvider();
  const vision = VISION_TASKS.has(task);
  const order =
    provider === "auto"
      ? vision
        ? ["google", "gateway"]
        : ["groq", "nvidia", "google", "gateway"]
      : [provider, ...["groq", "google", "nvidia", "gateway"].filter((p) => p !== provider)];
  return order.filter((p) => PROVIDERS[p].configured() && (!vision || PROVIDERS[p].vision));
}

/** The model the app will try first for a task (shown on the health check). */
export function modelName(task = "tag") {
  if (aiProvider() === "mock") return "mock";
  const first = providerChain(task)[0];
  return first ? `${first}:${PROVIDERS[first].modelId()}` : "none";
}

/** Which model produced a result (set by run(); falls back to the first choice). */
const servedBy = new WeakMap();
export function modelUsed(result, task) {
  return (result && servedBy.get(result)) ?? modelName(task);
}

/** Whether the AI has what it needs to run (used by the health check). */
export function aiConfigured() {
  if (aiProvider() === "mock") return true;
  return providerChain("extract").length > 0 && providerChain("tag").length > 0;
}

/** Health-check summary: which provider handles text and which handles images. */
export function aiSummary() {
  if (aiProvider() === "mock") return { text: "mock", vision: "mock" };
  return { text: providerChain("tag"), vision: providerChain("extract") };
}

/* ---------- Output schemas: the model must fill these exactly ---------- */

export const SyllabusOutput = z.object({
  topics: z
    .array(z.object({ name: z.string().min(2).max(80), description: z.string().max(240) }))
    .min(1)
    .max(25),
});

export const ExtractOutput = z.object({
  isExamPaper: z.boolean(),
  legibility: z.enum(["good", "fair", "poor"]),
  questions: z
    .array(
      z.object({
        number: z.string().min(1).max(16),
        text: z.string().min(3).max(4000),
        marks: z.number().min(0).max(100).nullable(),
        questionType: z.enum(QUESTION_TYPES),
      }),
    )
    .max(60),
});

export const PaperCheckOutput = z.object({ isExamPaper: z.boolean() });

export const TagOutput = z.object({
  tags: z.array(
    z.object({
      index: z.number().int(),
      topic: z.string(),
      confidence: z.number().min(0).max(1),
      difficulty: z.number().int().min(1).max(3),
    }),
  ),
});

export const PracticeOutput = z.object({
  question: z.string().min(20).max(3000),
  // Free text from the model, mapped to one of QUESTION_TYPES by toQuestionType().
  questionType: z.string().max(40),
  totalMarks: z.number().min(1).max(100),
  markingGuide: z
    .array(z.object({ point: z.string().min(3).max(400), marks: z.number().min(0.5).max(100) }))
    .min(2)
    .max(6),
  modelAnswer: z.string().min(10).max(2000),
});

export const GradeOutput = z.object({
  points: z.array(
    z.object({ index: z.number().int(), awarded: z.number().min(0), comment: z.string().max(400) }),
  ),
  strengths: z.array(z.string().max(200)).max(3),
  improvements: z.array(z.string().max(200)).max(3),
  summary: z.string().max(400),
});

const Guide = z
  .array(z.object({ point: z.string().min(3).max(400), marks: z.number().min(0.5).max(100) }))
  .min(2)
  .max(6);

export const MockOutput = z.object({
  questions: z
    .array(
      z.object({
        row: z.number().int(),
        question: z.string().min(20).max(3000),
        markingGuide: Guide,
        modelAnswer: z.string().min(10).max(1500),
      }),
    )
    .min(1)
    .max(15),
});

export const GuidesOutput = z.object({
  guides: z.array(
    z.object({ index: z.number().int(), markingGuide: Guide, modelAnswer: z.string().min(10).max(1500) }),
  ),
});

export const GradeMockOutput = z.object({
  items: z.array(
    z.object({
      index: z.number().int(),
      points: z.array(
        z.object({ index: z.number().int(), awarded: z.number().min(0), comment: z.string().max(300) }),
      ),
      feedback: z.string().max(300),
    }),
  ),
  strengths: z.array(z.string().max(200)).max(3),
  improvements: z.array(z.string().max(200)).max(3),
  summary: z.string().max(500),
});

export const ReadAnswerOutput = z.object({
  legible: z.boolean(),
  text: z.string().max(6000),
  note: z.string().max(300),
});

export const SolveOutput = z.object({
  concept: z.string().min(5).max(500),
  hints: z.array(z.string().min(5).max(400)).length(3),
  steps: z
    .array(z.object({ title: z.string().min(2).max(120), detail: z.string().min(2).max(1500) }))
    .min(2)
    .max(8),
  finalAnswer: z.string().min(1).max(600),
  commonMistakes: z.array(z.string().max(300)).min(1).max(3),
  checkYourself: z.object({ question: z.string().min(5).max(300), answer: z.string().min(1).max(400) }),
});

/* ---------- The schema a model is shown ---------- */

// Length, range and count limits stay in our own check (Zod), not in what the model is sent:
// Gemini compiles every limit into its output grammar and refuses a schema whose grammar grows
// too large ("too many states for serving"), which is what a 4,000-character question with up
// to 60 questions per paper did. The model still gets every field, type and allowed value.
const LIMIT_KEYS = new Set([
  "$schema",
  "minLength",
  "maxLength",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "minItems",
  "maxItems",
  "pattern",
  "format",
]);

export function withoutLimits(node) {
  if (Array.isArray(node)) return node.map(withoutLimits);
  if (!node || typeof node !== "object") return node;
  const out = {};
  for (const [key, value] of Object.entries(node)) {
    if (LIMIT_KEYS.has(key)) continue;
    // Inside "properties" the keys are field names (a field may well be called "format").
    out[key] =
      key === "properties"
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutLimits(v)]))
        : withoutLimits(value);
  }
  return out;
}

const wireSchemas = new WeakMap();
function wireSchema(schema) {
  if (!wireSchemas.has(schema)) {
    wireSchemas.set(
      schema,
      jsonSchema(withoutLimits(z.toJSONSchema(schema)), {
        validate: (value) => {
          const result = schema.safeParse(value);
          return result.success
            ? { success: true, value: result.data }
            : { success: false, error: result.error };
        },
      }),
    );
  }
  return wireSchemas.get(schema);
}

/* ---------- One call, validated, with a single stricter retry ---------- */

async function run(
  task,
  { system, content, schema, maxOutputTokens = 4000, attemptMs = ATTEMPT_MS, budgetMs = 52_000 },
) {
  if (aiProvider() === "mock") {
    return schema.parse(await mockTask(task, content));
  }
  const chain = providerChain(task);
  if (chain.length === 0) {
    throw new AiError(
      VISION_TASKS.has(task)
        ? "AI is not configured yet: reading papers needs a Gemini key (GOOGLE_GENERATIVE_AI_API_KEY)."
        : "AI is not configured yet: add NVIDIA_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY.",
    );
  }
  // Every attempt must fit inside the serverless limit (60 s). Each model gets a short slice of
  // the remaining time, so a slow or hanging model can never use up the whole request and the
  // next model still gets its turn.
  const deadline = Date.now() + budgetMs;
  const candidates = chain.flatMap((name) => candidateModels(name).map((id) => ({ name, id })));
  let lastError;
  for (const { name, id } of candidates) {
    const remaining = deadline - Date.now();
    if (remaining < 4_000) break;
    const started = Date.now();
    try {
      const output = await runOn(PROVIDERS[name].model(id), task, {
        system: name === "nvidia" ? `detailed thinking off\n${system}` : system,
        content,
        schema,
        maxOutputTokens,
        timeoutMs: Math.min(remaining, name === "groq" ? 12_000 : attemptMs),
        deadline,
      });
      servedBy.set(output, `${name}:${id}`);
      traceAiCall(`${name}:${id}`, Date.now() - started);
      return output;
    } catch (err) {
      lastError = err;
      console.error(
        `[ai] ${task} failed on ${name}:${id} after ${Date.now() - started}ms:`,
        err?.message ?? err,
      );
    }
  }
  throw new AiError(
    isQuotaError(lastError)
      ? "The AI's free daily limit is used up. Please try again later."
      : "The AI service did not respond properly. Please try again in a minute.",
    lastError,
  );
}

const ATTEMPT_MS = 24_000;

/** Models to try on a provider: the configured one, then optional backups (each has its own quota). */
function candidateModels(name) {
  const main = PROVIDERS[name].modelId();
  const list =
    name === "google"
      ? (process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.6-flash,gemini-3.5-flash-lite")
      : name === "groq"
        ? (process.env.GROQ_FALLBACK_MODELS ?? "openai/gpt-oss-20b")
        : "";
  const extra = list
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return [main, ...extra.filter((m) => m !== main)];
}

function isQuotaError(err) {
  const m = String(err?.message ?? "");
  return /quota|rate.?limit|\b429\b|free AI Gateway credit/i.test(m);
}

// Gemini 3 counts its thinking against maxOutputTokens; keep it low so the JSON isn't cut off.
// GPT-OSS on Groq: little reasoning, and constrained (strict) JSON output.
const PROVIDER_OPTIONS = {
  google: { thinkingConfig: { thinkingLevel: "minimal" } },
  groq: { reasoningEffort: "low", strictJsonSchema: true },
};

/** One provider: call with structured output; if the shape is wrong, retry once more strictly. */
async function runOn(
  model,
  task,
  { system, content, schema, maxOutputTokens, timeoutMs = 24_000, deadline },
) {
  const attempt = (extraRule = "") =>
    generateText({
      model,
      system: system + extraRule,
      messages: [{ role: "user", content }],
      output: Output.object({ schema: wireSchema(schema) }),
      temperature: task === "practice" || task === "mock" ? 0.7 : task === "solve" ? 0.3 : 0.1,
      maxOutputTokens,
      providerOptions: PROVIDER_OPTIONS,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(
        Math.max(3_000, Math.min(timeoutMs, deadline ? deadline - Date.now() : timeoutMs)),
      ),
    });

  try {
    return (await attempt()).output;
  } catch (err) {
    if (!NoObjectGeneratedError.isInstance(err)) throw err;
    if (deadline && deadline - Date.now() < 9_000) throw err;
    const raw = typeof err.text === "string" ? err.text : "";
    console.error(
      `[ai] ${task} unreadable reply: finish=${err.finishReason} usage=${JSON.stringify(err.usage)} ` +
        `chars=${raw.length} why=${JSON.stringify(String(err.cause?.message ?? "").slice(0, 300))} ` +
        `start=${JSON.stringify(raw.slice(0, 160))} end=${JSON.stringify(raw.slice(-160))}`,
    );
    // The model answered but not in the required shape: retry once, more strictly.
    const strict =
      "\n\nIMPORTANT: your previous reply did not match the required JSON schema. " +
      "Reply with one valid JSON object only, every required field present.";
    return (await attempt(strict)).output;
  }
}

const data = (s) => `<data>\n${s}\n</data>`;

/* ---------- Tasks used by the app ---------- */

export function extractTopics(outline) {
  return run("syllabus", {
    system: SYLLABUS_PROMPT,
    content: [{ type: "text", text: data(outline) }],
    schema: SyllabusOutput,
  });
}

/** No outline to paste: draft one from the model's own knowledge of the course's real curriculum. */
export function draftSyllabus(subjectLabel) {
  return run("draftSyllabus", {
    system: DRAFT_SYLLABUS_PROMPT,
    content: [{ type: "text", text: data(subjectLabel) }],
    schema: SyllabusOutput,
  });
}

/** Copies a student's handwritten answer from one photo. The question only helps reading. */
export function readAnswer({ photo, question }) {
  return run("readAnswer", {
    system: READ_ANSWER_PROMPT,
    content: [
      { type: "text", text: `The exam question (context only, do not answer it):\n${data(question)}` },
      { type: "file", mediaType: photo.contentType, data: photo.buffer },
    ],
    schema: ReadAnswerOutput,
    maxOutputTokens: 3000,
  });
}

/**
 * A quick yes/no before the full read: is this an exam paper at all? A tiny reply with a short
 * time limit, so a photo of something else gets a clear answer in seconds. (Asked to read every
 * question of a picture with none, a model can run on to its output limit and time out.)
 */
export function checkIsExamPaper(files) {
  return run("checkPaper", {
    system: CHECK_PAPER_PROMPT,
    content: files.map((f) => ({ type: "file", mediaType: f.contentType, data: f.buffer })),
    schema: PaperCheckOutput,
    maxOutputTokens: 200,
    // A yes/no is quick on a healthy model; one that stalls on an odd photo gets 7 s before the
    // next model is asked, so the second model always gets its turn.
    attemptMs: 7_000,
    budgetMs: 18_000,
  });
}

/** files: [{ buffer, contentType }] — phone photos (already compressed) or one PDF. */
export function extractQuestions(files, course, { budgetMs } = {}) {
  return run("extract", {
    budgetMs,
    system: EXTRACT_PROMPT,
    content: [
      {
        type: "text",
        text: `Course: ${course.code} ${course.title}. The paper has ${files.length} attached file(s), in page order.`,
      },
      ...files.map((f) => ({ type: "file", mediaType: f.contentType, data: f.buffer })),
    ],
    schema: ExtractOutput,
    maxOutputTokens: 8000,
  });
}

/**
 * topics: [{ code, name, description }], questions: [{ index, number, text, marks }],
 * corrections: [{ text, code }] — the student's own earlier fixes, used as examples.
 */
export function tagQuestions({ course, topics, questions, corrections }) {
  const topicList = topics
    .map((t) => `${t.code}: ${t.name}${t.description ? ` — ${t.description}` : ""}`)
    .join("\n");
  const questionList = questions
    .map((q) => `[${q.index}] (${q.number}${q.marks != null ? `, ${q.marks} marks` : ""}) ${q.text}`)
    .join("\n");
  const examples = corrections.length
    ? `\n\nThe student corrected these earlier tags:\n${corrections
        .map((c) => `- "${c.text.slice(0, 160)}" → ${c.code}`)
        .join("\n")}`
    : "";
  return run("tag", {
    system: TAG_PROMPT,
    content: [
      {
        type: "text",
        text: `Course: ${course.code} ${course.title}\n\nTopics:\n${topicList}${examples}\n\nQuestions:\n${data(questionList)}`,
      },
    ],
    schema: TagOutput,
    maxOutputTokens: 4000,
  });
}

export function generatePractice({ course, topic, examples, targetMarks }) {
  const list = examples
    .map((q, i) => `${i + 1}. (${q.questionType}${q.marks != null ? `, ${q.marks} marks` : ""}) ${q.text}`)
    .join("\n");
  return run("practice", {
    system: PRACTICE_PROMPT,
    content: [
      {
        type: "text",
        text:
          `Course: ${course.code} ${course.title}\nTopic: ${topic.name}` +
          `${topic.description ? ` — ${topic.description}` : ""}\nTarget marks: ${targetMarks}\n\n` +
          `Real past questions on this topic:\n${data(list || "(none yet — use the topic description)")}`,
      },
    ],
    schema: PracticeOutput,
  }).then((out) => {
    out.questionType = toQuestionType(out.questionType);
    out.question = tidyModelText(out.question);
    out.modelAnswer = tidyModelText(out.modelAnswer);
    return out;
  });
}

/** Maps a model's free-text question type ("essay", "short answer", "MCQ") to one the app knows. */
export function toQuestionType(value) {
  const v = String(value ?? "").toLowerCase();
  if (QUESTION_TYPES.includes(v)) return v;
  if (/mcq|multiple|choice|objective/.test(v)) return "mcq";
  if (/numer|calcul|problem|math/.test(v)) return "numerical";
  if (/deriv|proof|prove/.test(v)) return "derivation";
  if (/code|program/.test(v)) return "code";
  if (/design|draw|diagram/.test(v)) return "design";
  if (/short|brief/.test(v)) return "short";
  return "theory";
}

export function gradeAnswer({ item, answer, language }) {
  const guide = item.markingGuide.map((p, i) => `[${i}] (${p.marks} marks) ${p.point}`).join("\n");
  return run("grade", {
    system: gradePrompt(language),
    content: [
      {
        type: "text",
        text:
          `Question (${item.totalMarks} marks):\n${item.question}\n\nMarking guide:\n${guide}\n\n` +
          `Student's answer:\n${data(answer)}`,
      },
    ],
    schema: GradeOutput,
  });
}

const guideText = (g) => g.map((p, i) => `[${i}] (${p.marks} marks) ${p.point}`).join("\n");

/**
 * blueprint: [{ row, number, topicName, topicDescription, questionType, marks, examples: [text] }]
 */
export function generateMockPaper({ course, blueprint, reference }) {
  const rows = blueprint
    .map(
      (b) =>
        `Row ${b.row} — ${b.number} · ${b.marks} marks · type: ${b.questionType} · topic: ${b.topicName}` +
        `${b.topicDescription ? ` (${b.topicDescription})` : ""}\n` +
        (b.examples.length
          ? b.examples.map((e) => `   real past question: ${e.slice(0, 400)}`).join("\n")
          : "   (no past questions on this topic yet: use the topic description)"),
    )
    .join("\n");
  return run("mock", {
    system: MOCK_PROMPT,
    content: [
      {
        type: "text",
        text: `Course: ${course.code} ${course.title}\nModelled on: ${reference}\n\nBlueprint:\n${data(rows)}`,
      },
    ],
    schema: MockOutput,
    maxOutputTokens: 9000,
  }).then((out) => {
    for (const item of out.questions ?? []) {
      item.question = tidyModelText(item.question);
      item.modelAnswer = tidyModelText(item.modelAnswer);
    }
    return out;
  });
}

/** items: [{ index, text, marks }] — real past questions that need marking guides. */
export function writeMarkingGuides({ course, items }) {
  const list = items.map((q) => `[${q.index}] (${q.marks} marks) ${q.text}`).join("\n");
  return run("guides", {
    system: GUIDES_PROMPT,
    content: [{ type: "text", text: `Course: ${course.code} ${course.title}\n\nQuestions:\n${data(list)}` }],
    schema: GuidesOutput,
    maxOutputTokens: 7000,
  });
}

/** items: [{ index, question, marks, guide, answer }] — only answered questions are sent. */
export function gradeMockPaper({ course, items, language }) {
  const list = items
    .map(
      (it) =>
        `### Question ${it.index} (${it.marks} marks)\n${it.question}\nMarking guide:\n${guideText(it.guide)}\n` +
        `Student's answer:\n<data>\n${it.answer}\n</data>`,
    )
    .join("\n\n");
  return run("gradeMock", {
    system: gradeMockPrompt(language),
    content: [{ type: "text", text: `Course: ${course.code} ${course.title}\n\n${list}` }],
    schema: GradeMockOutput,
    maxOutputTokens: 8000,
  });
}

/**
 * The tutor. context: { course, topic, question: {text, marks, questionType}, guide?, similar: [text], level }
 */
function solveRequest({ course, topic, question, guide, similar, level, language }) {
  const parts = [
    `Course: ${course.code} ${course.title}`,
    topic ? `Topic: ${topic.name}${topic.description ? ` — ${topic.description}` : ""}` : "Topic: not tagged",
    `Student level on this topic: ${level}`,
    `Question (${question.marks != null ? `${question.marks} marks, ` : ""}${question.questionType}):\n${data(question.text)}`,
  ];
  if (guide?.length) parts.push(`Marking guide:\n${guideText(guide)}`);
  if (similar.length)
    parts.push(
      `Other real questions on this topic:\n${data(similar.map((t) => `- ${t.slice(0, 300)}`).join("\n"))}`,
    );
  return {
    system: solvePrompt(language),
    content: [{ type: "text", text: parts.join("\n\n") }],
    schema: SolveOutput,
    maxOutputTokens: 5000,
  };
}

export function solveQuestion(args) {
  return run("solve", solveRequest(args));
}

/**
 * The tutor, streamed: onPartial(partial) is called while the answer is being written, then the
 * full, validated answer is returned. Providers are tried in order as in run(); if one fails
 * part-way, onPartial(null) clears what was shown and the next one starts again.
 */
export async function streamSolveQuestion(args, onPartial) {
  const req = solveRequest(args);
  if (aiProvider() === "mock") {
    const out = req.schema.parse(await mockTask("solve", req.content));
    onPartial({ concept: out.concept });
    return out;
  }
  const chain = providerChain("solve");
  if (chain.length === 0) throw new AiError("AI is not configured yet: add a text model key.");
  const deadline = Date.now() + budgetMs;
  const candidates = chain.flatMap((name) => candidateModels(name).map((id) => ({ name, id })));
  let lastError;
  for (const { name, id } of candidates) {
    const remaining = deadline - Date.now();
    if (remaining < 6_000) break;
    const started = Date.now();
    let streamed = false;
    try {
      const result = streamText({
        model: PROVIDERS[name].model(id),
        system: name === "nvidia" ? `detailed thinking off\n${req.system}` : req.system,
        messages: [{ role: "user", content: req.content }],
        output: Output.object({ schema: req.schema }),
        temperature: 0.3,
        maxOutputTokens: req.maxOutputTokens,
        providerOptions: PROVIDER_OPTIONS,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(Math.min(remaining, 40_000)),
      });
      for await (const partial of result.partialOutputStream) {
        streamed = true;
        onPartial(partial);
      }
      const output = req.schema.parse(await result.output);
      servedBy.set(output, `${name}:${id}`);
      traceAiCall(`${name}:${id}`, Date.now() - started);
      return output;
    } catch (err) {
      lastError = err;
      console.error(
        `[ai] solve (stream) failed on ${name}:${id} after ${Date.now() - started}ms:`,
        err?.message ?? err,
      );
      if (streamed) onPartial(null);
    }
  }
  throw new AiError(
    isQuotaError(lastError)
      ? "The AI's free daily limit is used up. Please try again later."
      : "The AI service did not respond properly. Please try again in a minute.",
    lastError,
  );
}
