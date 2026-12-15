import { and, eq, ne, desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, readJson, ApiError } from "@/lib/http";
import { SolveInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedQuestion, getOwnedPractice, getOwnedCourse, getOwnedMock } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { solveQuestion, streamSolveQuestion, modelUsed, AiError } from "@/lib/ai";
import { PROMPT_VERSION } from "@/lib/prompts";
import { loadAttempts, levelFor } from "@/lib/course-data";

export const maxDuration = 60;

/** Resolves what the student is stuck on into one shape, checking it belongs to them. */
async function loadTarget(db, user, { targetType, targetId }) {
  if (targetType === "question") {
    const q = await getOwnedQuestion(targetId, user.id);
    return {
      courseId: q.courseId,
      topicId: q.topicId,
      text: q.text,
      marks: q.marks,
      questionType: q.questionType,
      guide: null,
      excludeId: q.id,
    };
  }
  if (targetType === "practice") {
    const p = await getOwnedPractice(targetId, user.id);
    return {
      courseId: p.courseId,
      topicId: p.topicId,
      text: p.question,
      marks: p.totalMarks,
      questionType: p.questionType,
      guide: p.markingGuide.points,
    };
  }
  const [item] = await db
    .select()
    .from(schema.mockItems)
    .where(and(eq(schema.mockItems.id, targetId), eq(schema.mockItems.userId, user.id)));
  if (!item) throw new ApiError(404, "Question not found.");
  const mock = await getOwnedMock(item.mockId, user.id);
  // No help while the clock is running: the mock must stay an honest test.
  if (mock.status !== "submitted") throw new ApiError(403, "Help unlocks after you submit the test.");
  return {
    courseId: mock.courseId,
    topicId: item.topicId,
    text: item.question,
    marks: item.marks,
    questionType: item.questionType,
    guide: item.markingGuide.points,
    excludeId: item.sourceQuestionId,
  };
}

/**
 * "Stuck? Get help": a grounded, multi-step tutor. It sees the topic, the student's own past
 * questions on it, their measured level and (when there is one) the marking guide, and answers
 * with a hint ladder plus a worked solution. Solutions are saved, so re-opening one is free.
 */
export const POST = route(async (req) => {
  const user = await requireUser(req);
  const input = await readJson(req, SolveInput);
  const db = await getDb();
  const target = await loadTarget(db, user, input);
  const language = user.feedbackLanguage;

  const key = and(
    eq(schema.solutions.userId, user.id),
    eq(schema.solutions.targetType, input.targetType),
    eq(schema.solutions.targetId, input.targetId),
    eq(schema.solutions.language, language),
  );
  const [cached] = await db.select().from(schema.solutions).where(key);
  if (cached) return json({ solution: cached.content, cached: true });

  const course = await getOwnedCourse(target.courseId, user.id);
  const [topic] = target.topicId
    ? await db.select().from(schema.topics).where(eq(schema.topics.id, target.topicId))
    : [null];
  const similar = target.topicId
    ? await db
        .select({ text: schema.questions.text })
        .from(schema.questions)
        .where(
          and(
            eq(schema.questions.topicId, target.topicId),
            eq(schema.questions.userId, user.id),
            target.excludeId ? ne(schema.questions.id, target.excludeId) : undefined,
          ),
        )
        .orderBy(desc(schema.questions.createdAt))
        .limit(3)
    : [];
  const level = levelFor(await loadAttempts(db, course.id, user.id), target.topicId);

  await assertCredits(user.id, "solve");
  const args = {
    course,
    topic,
    question: { text: target.text, marks: target.marks, questionType: target.questionType },
    guide: target.guide,
    similar: similar.map((s) => s.text),
    level,
    language,
  };
  const save = (solution) =>
    db
      .insert(schema.solutions)
      .values({
        userId: user.id,
        ...input,
        content: solution,
        language,
        model: modelUsed(solution, "solve"),
        promptVersion: PROMPT_VERSION,
      })
      .onConflictDoNothing();

  // Streaming (the tutor panel asks for it): one JSON object per line, so the answer fills in
  // while it is written. {type:"partial"} lines, then {type:"done"} or {type:"error"}.
  if (req.headers.get("accept")?.includes("application/x-ndjson")) {
    const encoder = new TextEncoder();
    const body = new ReadableStream({
      async start(controller) {
        const send = (obj) => controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
        try {
          const solution = await streamSolveQuestion(args, (partial) =>
            send({ type: "partial", data: partial }),
          );
          await recordUsage(user.id, "solve", true);
          await save(solution);
          send({ type: "done", solution });
        } catch (err) {
          await recordUsage(user.id, "solve", false).catch(() => {});
          if (!(err instanceof AiError)) console.error("[api] solve stream:", err);
          send({
            type: "error",
            error:
              err instanceof AiError ? err.message : "Something went wrong on our side. Please try again.",
          });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(body, {
      headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
    });
  }

  let solution;
  try {
    solution = await solveQuestion(args);
    await recordUsage(user.id, "solve", true);
  } catch (err) {
    await recordUsage(user.id, "solve", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }
  await save(solution);
  return json({ solution, cached: false }, 201);
});
