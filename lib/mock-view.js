import "server-only";
import { and, eq, asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { listTopics } from "@/lib/data";

/**
 * A mock paper as the student may see it. Until it is submitted, marking guides,
 * model answers and marks are withheld, so the test stays a real test.
 */
export async function mockView(mock, userId) {
  const db = await getDb();
  const [items, topics] = await Promise.all([
    db
      .select()
      .from(schema.mockItems)
      .where(and(eq(schema.mockItems.mockId, mock.id), eq(schema.mockItems.userId, userId)))
      .orderBy(asc(schema.mockItems.position)),
    listTopics(mock.courseId, userId),
  ]);
  const topicName = new Map(topics.map((t) => [t.id, t.name]));
  const done = mock.status === "submitted";
  const endsAt = mock.startedAt
    ? new Date(new Date(mock.startedAt).getTime() + mock.durationMinutes * 60000)
    : null;
  return {
    mock: { ...mock, endsAt },
    items: items.map((it) => ({
      id: it.id,
      position: it.position,
      number: it.number,
      source: it.source,
      sourceLabel: it.sourceLabel,
      topicId: it.topicId,
      topicName: topicName.get(it.topicId) ?? null,
      question: it.question,
      questionType: it.questionType,
      marks: it.marks,
      answer: it.answer,
      ...(done ? { awarded: it.awarded, feedback: it.feedback, markingGuide: it.markingGuide } : {}),
    })),
  };
}
