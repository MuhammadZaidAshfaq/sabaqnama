import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, readJson, ApiError } from "@/lib/http";
import { QuestionPatch } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedQuestion, getOwnedTopic } from "@/lib/data";

/**
 * Edit a question or correct its topic. Any edit marks it "reviewed": reviewed tags are
 * the ground truth for measuring the AI's accuracy, and corrections become examples
 * that the tagger sees next time (the feedback loop).
 */
export const PATCH = route(async (req, ctx) => {
  const user = await requireUser(req);
  const question = await getOwnedQuestion(await idParam(ctx), user.id);
  const input = await readJson(req, QuestionPatch);
  if (input.topicId) {
    const topic = await getOwnedTopic(input.topicId, user.id);
    if (topic.courseId !== question.courseId)
      throw new ApiError(400, "That topic belongs to another course.");
  }
  const db = await getDb();
  const [updated] = await db
    .update(schema.questions)
    .set({ ...input, reviewed: true })
    .where(and(eq(schema.questions.id, question.id), eq(schema.questions.userId, user.id)))
    .returning();
  return json({ question: updated });
});

export const DELETE = route(async (req, ctx) => {
  const user = await requireUser(req);
  const question = await getOwnedQuestion(await idParam(ctx), user.id);
  const db = await getDb();
  await db
    .delete(schema.questions)
    .where(and(eq(schema.questions.id, question.id), eq(schema.questions.userId, user.id)));
  return json({ ok: true });
});
