import { and, eq, asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, readJson, ApiError } from "@/lib/http";
import { MockAnswersInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedMock, getOwnedCourse, listTopics } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { gradeMockPaper, AiError } from "@/lib/ai";
import { scoreMock, topicBreakdown } from "@/lib/mock";
import { saveAnswers } from "@/lib/mock-answers";
import { mockView } from "@/lib/mock-view";

export const maxDuration = 60;

const GRACE_MINUTES = 2;

/** Saves the final answers, marks the whole paper in one AI call, and records the result. */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  let mock = await getOwnedMock(await idParam(ctx), user.id);
  const { answers } = await readJson(req, MockAnswersInput);
  if (mock.status !== "in_progress") {
    throw new ApiError(
      409,
      mock.status === "submitted" ? "This test is already submitted." : "Start the test first.",
    );
  }
  const db = await getDb();
  await saveAnswers(db, mock, user.id, answers);
  const course = await getOwnedCourse(mock.courseId, user.id);
  const items = await db
    .select()
    .from(schema.mockItems)
    .where(and(eq(schema.mockItems.mockId, mock.id), eq(schema.mockItems.userId, user.id)))
    .orderBy(asc(schema.mockItems.position));

  const answered = items.map((it, i) => ({ it, index: i + 1 })).filter(({ it }) => it.answer.trim());
  let grade = null;
  let overall = { strengths: [], improvements: [], summary: "No questions were answered." };
  if (answered.length) {
    await assertCredits(user.id, "mockGrade");
    try {
      grade = await gradeMockPaper({
        course,
        language: user.feedbackLanguage,
        items: answered.map(({ it, index }) => ({
          index,
          question: it.question,
          marks: it.marks,
          guide: it.markingGuide.points,
          answer: it.answer,
        })),
      });
      await recordUsage(user.id, "mockGrade", true);
      overall = { strengths: grade.strengths, improvements: grade.improvements, summary: grade.summary };
    } catch (err) {
      await recordUsage(user.id, "mockGrade", false);
      // The test stays "in progress" with every answer saved, so the student can simply submit again.
      if (err instanceof AiError) throw new ApiError(502, `${err.message} Your answers are saved.`);
      throw err;
    }
  }

  const results = scoreMock(items, grade);
  const score = results.reduce((s, r) => s + r.awarded, 0);
  const now = new Date();
  const minutesUsed = Math.round((now - new Date(mock.startedAt)) / 60000);
  const topics = await listTopics(mock.courseId, user.id);
  const breakdown = topicBreakdown(
    items.map((it, i) => ({ topicId: it.topicId, marks: it.marks, awarded: results[i].awarded })),
    new Map(topics.map((t) => [t.id, t])),
  );

  await db.transaction(async (tx) => {
    for (const r of results) {
      await tx
        .update(schema.mockItems)
        .set({ awarded: r.awarded, feedback: r.feedback })
        .where(eq(schema.mockItems.id, r.id));
    }
    [mock] = await tx
      .update(schema.mockPapers)
      .set({
        status: "submitted",
        submittedAt: now,
        score,
        summary: {
          ...overall,
          minutesUsed,
          overtime: minutesUsed > mock.durationMinutes + GRACE_MINUTES,
          answered: answered.length,
          breakdown,
        },
      })
      .where(eq(schema.mockPapers.id, mock.id))
      .returning();
  });
  return json(await mockView(mock, user.id));
});
