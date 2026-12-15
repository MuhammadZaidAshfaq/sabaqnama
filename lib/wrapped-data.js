import "server-only";
import { and, eq, count } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getOwnedCourse } from "@/lib/data";
import { summarizeWrapped } from "@/lib/wrapped";

/** Loads one course's rows (checked to belong to the user) and sums them up for Exam Wrapped. */
export async function loadWrapped(userId, courseId) {
  const course = await getOwnedCourse(courseId, userId);
  const db = await getDb();
  const mine = (t) => and(eq(t.userId, userId), eq(t.courseId, course.id));
  const [papers, [{ n: questionCount }], topics, attempts, mocks] = await Promise.all([
    db
      .select({ createdAt: schema.papers.createdAt })
      .from(schema.papers)
      .where(and(mine(schema.papers), eq(schema.papers.status, "ready"))),
    db.select({ n: count() }).from(schema.questions).where(mine(schema.questions)),
    db
      .select({ id: schema.topics.id, name: schema.topics.name })
      .from(schema.topics)
      .where(mine(schema.topics)),
    db
      .select({
        topicId: schema.practiceItems.topicId,
        score: schema.attempts.score,
        totalMarks: schema.attempts.totalMarks,
        createdAt: schema.attempts.createdAt,
      })
      .from(schema.attempts)
      .innerJoin(schema.practiceItems, eq(schema.attempts.practiceId, schema.practiceItems.id))
      .where(and(eq(schema.attempts.userId, userId), eq(schema.practiceItems.courseId, course.id))),
    db
      .select({
        score: schema.mockPapers.score,
        totalMarks: schema.mockPapers.totalMarks,
        submittedAt: schema.mockPapers.submittedAt,
      })
      .from(schema.mockPapers)
      .where(and(mine(schema.mockPapers), eq(schema.mockPapers.status, "submitted"))),
  ]);
  return {
    course: { id: course.id, code: course.code, title: course.title.replace(/\s*\(sample\)\s*$/i, "") },
    wrapped: summarizeWrapped({ papers, questionCount: Number(questionCount), topics, attempts, mocks }),
  };
}
