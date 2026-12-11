import "server-only";
import { and, eq } from "drizzle-orm";
import { schema } from "@/db";
import {
  SAMPLE_COURSE,
  SAMPLE_TOPICS,
  SAMPLE_PAPERS,
  SAMPLE_PRACTICE,
  SAMPLE_UNIVERSITY,
} from "@/lib/sample-data";

/** Creates the sample course for one user inside a transaction. Returns the course. */
export async function createSampleCourse(db, userId) {
  const [existing] = await db
    .select({ id: schema.courses.id })
    .from(schema.courses)
    .where(and(eq(schema.courses.userId, userId), eq(schema.courses.isSample, true)));
  if (existing) return { id: existing.id, alreadyExisted: true };

  const examDate = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  return db.transaction(async (tx) => {
    const [course] = await tx
      .insert(schema.courses)
      .values({ ...SAMPLE_COURSE, userId, examDate, isSample: true })
      .returning();
    const topics = await tx
      .insert(schema.topics)
      .values(
        SAMPLE_TOPICS.map(([name, description], position) => ({
          name,
          description,
          position,
          userId,
          courseId: course.id,
        })),
      )
      .returning();

    for (const paper of SAMPLE_PAPERS) {
      const totalMarks = paper.questions.reduce((s, q) => s + q[2], 0);
      const [row] = await tx
        .insert(schema.papers)
        .values({
          userId,
          courseId: course.id,
          term: paper.term,
          year: paper.year,
          examType: paper.examType,
          university: SAMPLE_UNIVERSITY,
          heldOn: paper.heldOn,
          status: "ready",
          totalMarks,
          model: "sample",
        })
        .returning();
      await tx.insert(schema.questions).values(
        paper.questions.map(([number, text, marks, questionType, t], position) => ({
          userId,
          courseId: course.id,
          paperId: row.id,
          number,
          text,
          marks,
          questionType,
          difficulty: questionType === "short" ? 1 : questionType === "theory" ? 2 : 3,
          topicId: topics[t].id,
          aiTopicId: topics[t].id,
          tagConfidence: 0.9,
          position,
        })),
      );
    }

    for (const p of SAMPLE_PRACTICE) {
      const points = p.guide.map(([point, marks]) => ({ point, marks }));
      const [item] = await tx
        .insert(schema.practiceItems)
        .values({
          userId,
          courseId: course.id,
          topicId: topics[p.topicIndex].id,
          question: p.question,
          questionType: p.questionType,
          totalMarks: p.totalMarks,
          markingGuide: { points, modelAnswer: p.modelAnswer },
          model: "sample",
        })
        .returning();
      for (const [n, a] of p.attempts.entries()) {
        await tx.insert(schema.attempts).values({
          userId,
          practiceId: item.id,
          answer: "(Sample answer — written for the demo course.)",
          score: a.score,
          totalMarks: p.totalMarks,
          feedback: {
            points: points.map((g, i) => ({
              point: g.point,
              max: g.marks,
              awarded: a.points[i],
              comment: a.points[i] >= g.marks ? "Fully correct." : "Partly correct — see the marking guide.",
            })),
            strengths: ["Clear structure."],
            improvements: ["Show every intermediate step."],
            summary: "Sample feedback for the demo course.",
          },
          model: "sample",
          createdAt: new Date(Date.now() - (p.attempts.length - n) * 2 * 24 * 60 * 60 * 1000),
        });
      }
    }
    return { id: course.id, alreadyExisted: false };
  });
}
