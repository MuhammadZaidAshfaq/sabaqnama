import { getDb, schema } from "@/db";
import { route, json, idParam, readJson, ApiError } from "@/lib/http";
import { AttemptInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedPractice } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { gradeAnswer, modelUsed, AiError } from "@/lib/ai";
import { scoreAttempt } from "@/lib/practice";

export const maxDuration = 60;

/** Grades a typed answer against the stored marking guide; the score feeds topic mastery. */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const item = await getOwnedPractice(await idParam(ctx), user.id);
  const { answer } = await readJson(req, AttemptInput);
  await assertCredits(user.id, "grade");

  const guide = item.markingGuide.points;
  let grade;
  try {
    grade = await gradeAnswer({
      item: { question: item.question, totalMarks: item.totalMarks, markingGuide: guide },
      answer,
      language: user.feedbackLanguage,
    });
    await recordUsage(user.id, "grade", true);
  } catch (err) {
    await recordUsage(user.id, "grade", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }

  const { points, score } = scoreAttempt(guide, grade);
  const db = await getDb();
  const [attempt] = await db
    .insert(schema.attempts)
    .values({
      userId: user.id,
      practiceId: item.id,
      answer,
      score,
      totalMarks: item.totalMarks,
      feedback: {
        points,
        strengths: grade.strengths,
        improvements: grade.improvements,
        summary: grade.summary,
      },
      model: modelUsed(grade, "grade"),
    })
    .returning();
  return json({ attempt }, 201);
});
