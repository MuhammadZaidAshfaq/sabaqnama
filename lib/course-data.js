import "server-only";
import { and, eq, desc, isNotNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { listTopics } from "@/lib/data";
import { computeRadar } from "@/lib/radar";

/**
 * Every graded answer for a course, newest first, as { topicId, score, totalMarks, createdAt }:
 * practice attempts plus questions from submitted mock exams. Both feed topic mastery.
 */
export async function loadAttempts(db, courseId, userId) {
  const [practice, mocks] = await Promise.all([
    db
      .select({
        topicId: schema.practiceItems.topicId,
        score: schema.attempts.score,
        totalMarks: schema.attempts.totalMarks,
        createdAt: schema.attempts.createdAt,
      })
      .from(schema.attempts)
      .innerJoin(schema.practiceItems, eq(schema.attempts.practiceId, schema.practiceItems.id))
      .where(and(eq(schema.practiceItems.courseId, courseId), eq(schema.practiceItems.userId, userId))),
    db
      .select({
        topicId: schema.mockItems.topicId,
        score: schema.mockItems.awarded,
        totalMarks: schema.mockItems.marks,
        createdAt: schema.mockPapers.submittedAt,
      })
      .from(schema.mockItems)
      .innerJoin(schema.mockPapers, eq(schema.mockItems.mockId, schema.mockPapers.id))
      .where(
        and(
          eq(schema.mockPapers.courseId, courseId),
          eq(schema.mockPapers.userId, userId),
          eq(schema.mockPapers.status, "submitted"),
          isNotNull(schema.mockItems.awarded),
        ),
      ),
  ]);
  return [...practice, ...mocks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/** Everything the Exam Radar needs for one course, plus the computed radar. */
export async function loadRadar(courseId, userId) {
  const db = await getDb();
  const mine = (t) => and(eq(t.courseId, courseId), eq(t.userId, userId));
  const [topics, papers, questions, attempts] = await Promise.all([
    listTopics(courseId, userId),
    db
      .select()
      .from(schema.papers)
      .where(and(mine(schema.papers), eq(schema.papers.status, "ready"))),
    db
      .select({
        id: schema.questions.id,
        paperId: schema.questions.paperId,
        topicId: schema.questions.topicId,
        marks: schema.questions.marks,
        number: schema.questions.number,
        text: schema.questions.text,
        questionType: schema.questions.questionType,
        position: schema.questions.position,
      })
      .from(schema.questions)
      .where(mine(schema.questions))
      .orderBy(desc(schema.questions.createdAt)),
    loadAttempts(db, courseId, userId),
  ]);
  return {
    topics,
    papers,
    questions,
    attempts,
    radar: computeRadar({ topics, papers, questions, attempts }),
  };
}

/** A short description of how well the student knows a topic, for pitching explanations. */
export function levelFor(attempts, topicId) {
  const recent = attempts.filter((a) => a.topicId === topicId).slice(0, 3);
  if (!recent.length) return "unknown (no practice on this topic yet): explain from the basics";
  const pct = Math.round((100 * recent.reduce((s, a) => s + a.score / a.totalMarks, 0)) / recent.length);
  if (pct < 40) return `beginner (scores about ${pct}% on this topic): explain basics carefully`;
  if (pct < 70) return `intermediate (scores about ${pct}%): focus on the steps they are likely missing`;
  return `strong (scores about ${pct}%): be concise and focus on full-marks detail`;
}
