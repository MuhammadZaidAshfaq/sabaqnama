import { and, eq, desc, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, check, readJson, ApiError } from "@/lib/http";
import { PracticeInput, uuid } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, getOwnedTopic } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { generatePractice, modelUsed, AiError } from "@/lib/ai";
import { similarity, median, normaliseGuide } from "@/lib/practice";

export const maxDuration = 60;

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const courseId = check(uuid, req.nextUrl.searchParams.get("courseId"));
  await getOwnedCourse(courseId, user.id);
  const db = await getDb();
  const p = schema.practiceItems;
  const items = await db
    .select({
      id: p.id,
      question: p.question,
      questionType: p.questionType,
      totalMarks: p.totalMarks,
      topicId: p.topicId,
      topicName: schema.topics.name,
      createdAt: p.createdAt,
      attemptCount:
        sql`(select count(*) from attempts a where a.practice_id = "practice_items"."id")`.mapWith(Number),
      bestScore:
        sql`(select max(a.score) from attempts a where a.practice_id = "practice_items"."id")`.mapWith(
          Number,
        ),
    })
    .from(p)
    .leftJoin(schema.topics, eq(p.topicId, schema.topics.id))
    .where(and(eq(p.courseId, courseId), eq(p.userId, user.id)))
    .orderBy(desc(p.createdAt))
    .limit(50);
  return json({ items });
});

/** Generates a new exam-style question grounded in the student's real past questions. */
export const POST = route(async (req) => {
  const user = await requireUser(req);
  const { courseId, topicId } = await readJson(req, PracticeInput);
  const course = await getOwnedCourse(courseId, user.id);
  const topic = await getOwnedTopic(topicId, user.id);
  if (topic.courseId !== course.id) throw new ApiError(400, "That topic belongs to another course.");

  const db = await getDb();
  const examples = await db
    .select()
    .from(schema.questions)
    .where(and(eq(schema.questions.topicId, topic.id), eq(schema.questions.userId, user.id)))
    .orderBy(desc(schema.questions.reviewed), desc(schema.questions.createdAt))
    .limit(6);
  const targetMarks = median(examples.map((q) => q.marks)) ?? 5;

  await assertCredits(user.id, "practice");
  let draft;
  try {
    draft = await generatePractice({ course, topic, examples, targetMarks });
    // Verify it is genuinely new: too many shared words with a past question → one retry.
    if (examples.some((q) => similarity(q.text, draft.question) > 0.7)) {
      draft = await generatePractice({ course, topic, examples, targetMarks });
      if (examples.some((q) => similarity(q.text, draft.question) > 0.7)) {
        throw new AiError("The AI repeated a past question. Please try again.");
      }
    }
    await recordUsage(user.id, "practice", true);
  } catch (err) {
    await recordUsage(user.id, "practice", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }

  const [item] = await db
    .insert(schema.practiceItems)
    .values({
      userId: user.id,
      courseId: course.id,
      topicId: topic.id,
      question: draft.question.trim(),
      questionType: draft.questionType,
      totalMarks: targetMarks,
      markingGuide: {
        points: normaliseGuide(draft.markingGuide, targetMarks),
        modelAnswer: draft.modelAnswer.trim(),
      },
      sourceQuestionIds: examples.map((q) => q.id),
      model: modelUsed(draft, "practice"),
    })
    .returning();
  return json({ item }, 201);
});
