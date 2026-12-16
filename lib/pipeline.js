import "server-only";
import { and, eq, isNotNull, desc, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { checkIsExamPaper, extractQuestions, tagQuestions, modelUsed } from "@/lib/ai";
import { PROMPT_VERSION } from "@/lib/prompts";
import { listTopics } from "@/lib/data";

/** A failure we can explain to the student (bad photo, not a paper, ...). */
export class PipelineError extends Error {}

const MAX_QUESTIONS_PER_TAG_CALL = 60;

/** Step 5 (verify) for extraction: clean the model's transcription before trusting it. */
export function cleanExtraction(extraction) {
  if (!extraction.isExamPaper) {
    throw new PipelineError(
      "This doesn't look like an exam paper. Upload clear photos of a past quiz, mid or final.",
    );
  }
  const seen = new Set();
  const usedNumbers = new Map();
  const questions = [];
  for (const q of extraction.questions) {
    const text = q.text.replace(/\s+/g, " ").trim();
    const key = text.toLowerCase();
    if (text.length < 5 || seen.has(key)) continue; // drop fragments and duplicates
    seen.add(key);
    let number = q.number.replace(/\s+/g, "").slice(0, 16) || `Q${questions.length + 1}`;
    const n = (usedNumbers.get(number) ?? 0) + 1;
    usedNumbers.set(number, n);
    if (n > 1) number = `${number}#${n}`.slice(0, 16);
    questions.push({ ...q, number, text });
  }
  if (questions.length === 0) {
    throw new PipelineError(
      extraction.legibility === "poor"
        ? "The photos were too blurry to read. Retake them in good light, flat and in focus."
        : "No questions were found on these pages. Check that you uploaded the question paper.",
    );
  }
  return { questions, legibility: extraction.legibility };
}

/** The student's own past corrections in this course become examples for the tagger. */
async function recentCorrections(db, courseId, userId, codeOf) {
  const rows = await db
    .select({ text: schema.questions.text, topicId: schema.questions.topicId })
    .from(schema.questions)
    .where(
      and(
        eq(schema.questions.courseId, courseId),
        eq(schema.questions.userId, userId),
        eq(schema.questions.reviewed, true),
        isNotNull(schema.questions.topicId),
        sql`${schema.questions.topicId} is distinct from ${schema.questions.aiTopicId}`,
      ),
    )
    .orderBy(desc(schema.questions.createdAt))
    .limit(12);
  return rows
    .filter((r) => codeOf.has(r.topicId))
    .map((r) => ({ text: r.text, code: codeOf.get(r.topicId) }));
}

/** Steps 3–5 for tagging: prepare topic codes, call the model, verify every tag. */
export async function tagWithTopics({ db, course, userId, topics, questions }) {
  const codeOf = new Map(topics.map((t, i) => [t.id, `T${i + 1}`]));
  const idOf = new Map(topics.map((t, i) => [`T${i + 1}`, t.id]));
  const corrections = await recentCorrections(db, course.id, userId, codeOf);
  const result = await tagQuestions({
    course,
    topics: topics.map((t) => ({ code: codeOf.get(t.id), name: t.name, description: t.description })),
    questions: questions.map((q, i) => ({ index: i + 1, number: q.number, text: q.text, marks: q.marks })),
    corrections,
  });
  const byIndex = new Map(result.tags.map((t) => [t.index, t]));
  // A tag pointing at an unknown topic, or a missing tag, becomes "untagged" — never a crash.
  return questions.map((_, i) => {
    const tag = byIndex.get(i + 1);
    const topicId = tag ? (idOf.get(tag.topic) ?? null) : null;
    return {
      topicId,
      confidence: topicId ? tag.confidence : 0,
      difficulty: tag?.difficulty ?? 2,
    };
  });
}

/**
 * The core AI workflow: photos → transcription → verification → topic tagging →
 * verification → stored questions. Throws PipelineError or AiError on failure.
 */
export async function processPaper({ userId, course, paper, files }) {
  const db = await getDb();
  const topics = await listTopics(course.id, userId);
  if (topics.length < 3) throw new PipelineError("Add at least 3 syllabus topics before scanning papers.");

  // Quick check first, so a photo of something else is turned away in seconds with a clear
  // reason. If the check itself fails, the full read decides as before.
  const started = Date.now();
  const check = await checkIsExamPaper(files).catch(() => null);
  if (check && !check.isExamPaper) cleanExtraction({ isExamPaper: false, questions: [] });
  const raw = await extractQuestions(files, course, { budgetMs: 52_000 - (Date.now() - started) });
  const extraction = cleanExtraction(raw);
  const questions = extraction.questions.slice(0, MAX_QUESTIONS_PER_TAG_CALL);
  const tags = await tagWithTopics({ db, course, userId, topics, questions });

  const rows = questions.map((q, i) => ({
    userId,
    courseId: course.id,
    paperId: paper.id,
    number: q.number,
    text: q.text,
    marks: q.marks,
    questionType: q.questionType,
    difficulty: tags[i].difficulty,
    topicId: tags[i].topicId,
    aiTopicId: tags[i].topicId,
    tagConfidence: tags[i].confidence,
    position: i,
  }));
  const printedTotal = rows.reduce((s, r) => s + (r.marks ?? 0), 0);

  await db.transaction(async (tx) => {
    await tx.delete(schema.questions).where(eq(schema.questions.paperId, paper.id));
    await tx.insert(schema.questions).values(rows);
    await tx
      .update(schema.papers)
      .set({
        status: "ready",
        errorMessage:
          extraction.legibility === "fair" ? "Some words were hard to read — please review." : null,
        totalMarks: printedTotal || null,
        model: modelUsed(raw, "extract"),
        promptVersion: PROMPT_VERSION,
      })
      .where(eq(schema.papers.id, paper.id));
  });
  return { questionCount: rows.length, legibility: extraction.legibility };
}

/** Re-tags questions the student hasn't reviewed (e.g. after editing the syllabus). */
export async function retagCourse({ userId, course }) {
  const db = await getDb();
  const topics = await listTopics(course.id, userId);
  if (topics.length < 3) throw new PipelineError("Add at least 3 syllabus topics first.");
  const pending = await db
    .select()
    .from(schema.questions)
    .where(
      and(
        eq(schema.questions.courseId, course.id),
        eq(schema.questions.userId, userId),
        eq(schema.questions.reviewed, false),
      ),
    )
    .orderBy(schema.questions.createdAt)
    .limit(MAX_QUESTIONS_PER_TAG_CALL);
  if (pending.length === 0) return { updated: 0 };
  const tags = await tagWithTopics({ db, course, userId, topics, questions: pending });
  await db.transaction(async (tx) => {
    for (let i = 0; i < pending.length; i += 1) {
      await tx
        .update(schema.questions)
        .set({
          topicId: tags[i].topicId,
          aiTopicId: tags[i].topicId,
          tagConfidence: tags[i].confidence,
          difficulty: tags[i].difficulty,
        })
        .where(eq(schema.questions.id, pending[i].id));
    }
  });
  return { updated: pending.length };
}
