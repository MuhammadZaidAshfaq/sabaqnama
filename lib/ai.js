import "server-only";
import { z } from "zod";
import { generateText, Output, NoObjectGeneratedError, gateway } from "ai";
import { createGoogle } from "@ai-sdk/google";
import { QUESTION_TYPES } from "@/lib/validators";
import {
  SYLLABUS_PROMPT,
  EXTRACT_PROMPT,
  TAG_PROMPT,
  PRACTICE_PROMPT,
  MOCK_PROMPT,
  GUIDES_PROMPT,
  gradePrompt,
  gradeMockPrompt,
  solvePrompt,
} from "@/lib/prompts";
import { mockTask } from "@/lib/ai-mock";

// ALL provider-specific code lives in this file (guide §12.3). To switch provider,
// change only getModel(). AI_PROVIDER=mock gives deterministic answers for tests.

export class AiError extends Error {
  constructor(message, cause) {
    super(message);
    this.cause = cause;
  }
}

// AI_PROVIDER: "google" (default, own Gemini key), "gateway" (Vercel AI Gateway — on Vercel it
// authenticates with the deployment's OIDC token, so no key is stored) or "mock" (tests).
export function aiProvider() {
  return ["mock", "gateway"].includes(process.env.AI_PROVIDER) ? process.env.AI_PROVIDER : "google";
}

export function modelName() {
  const provider = aiProvider();
  if (provider === "mock") return "mock";
  return process.env.AI_MODEL || (provider === "gateway" ? "google/gemini-3.6-flash" : "gemini-3.6-flash");
}

/** Whether the AI has what it needs to run (used by the health check). */
export function aiConfigured() {
  const provider = aiProvider();
  if (provider === "mock") return true;
  if (provider === "gateway")
    return Boolean(process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL);
  return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

function getModel() {
  if (aiProvider() === "gateway") return gateway(modelName());
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) throw new AiError("AI is not configured yet (missing GOOGLE_GENERATIVE_AI_API_KEY).");
  return createGoogle({ apiKey })(modelName());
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
  questionType: z.enum(QUESTION_TYPES),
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

/* ---------- One call, validated, with a single stricter retry ---------- */

async function run(task, { system, content, schema, maxOutputTokens = 2000 }) {
  if (aiProvider() === "mock") {
    return schema.parse(await mockTask(task, content));
  }
  const model = getModel();
  const attempt = (extraRule = "") =>
    generateText({
      model,
      system: system + extraRule,
      messages: [{ role: "user", content }],
      output: Output.object({ schema }),
      temperature: task === "practice" || task === "mock" ? 0.7 : task === "solve" ? 0.3 : 0.1,
      maxOutputTokens,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(55_000),
    });

  try {
    try {
      return (await attempt()).output;
    } catch (err) {
      if (!NoObjectGeneratedError.isInstance(err)) throw err;
      // The model answered but not in the required shape: retry once, more strictly.
      const strict =
        "\n\nIMPORTANT: your previous reply did not match the required JSON schema. " +
        "Reply with one valid JSON object only, every required field present.";
      return (await attempt(strict)).output;
    }
  } catch (err) {
    if (err instanceof AiError) throw err;
    console.error(`[ai] ${task} failed:`, err?.message ?? err);
    throw new AiError("The AI service did not respond properly. Please try again in a minute.", err);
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

/** files: [{ buffer, contentType }] — phone photos (already compressed) or one PDF. */
export function extractQuestions(files, course) {
  return run("extract", {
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
  });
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
export function solveQuestion({ course, topic, question, guide, similar, level, language }) {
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
  return run("solve", {
    system: solvePrompt(language),
    content: [{ type: "text", text: parts.join("\n\n") }],
    schema: SolveOutput,
    maxOutputTokens: 5000,
  });
}
