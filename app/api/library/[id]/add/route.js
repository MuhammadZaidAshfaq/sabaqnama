import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, readJson, ApiError } from "@/lib/http";
import { LibraryAddInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, listTopics } from "@/lib/data";
import { assertCredits, creditsUsedToday, dailyLimit, AI_COST, recordUsage } from "@/lib/limits";
import { tagWithTopics } from "@/lib/pipeline";
import { AiError } from "@/lib/ai";
import { courseFor } from "@/lib/catalog";
import { getVisibleLibraryPaper, libraryQuestions, coursePaperFields } from "@/lib/library";

export const maxDuration = 60;

/**
 * "Practise this paper": copies a library paper's questions into one of the student's courses
 * (or a new course for that subject), so the Radar, mock exams and tutor all work on it.
 * The page images stay in the library; the copy links back to it.
 */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const lib = await getVisibleLibraryPaper(await idParam(ctx), user.id);
  const { courseId } = await readJson(req, LibraryAddInput);
  const db = await getDb();

  let course;
  if (courseId) {
    course = await getOwnedCourse(courseId, user.id);
  } else {
    const { code, title } = courseFor(lib);
    [course] = await db
      .select()
      .from(schema.courses)
      .where(
        and(
          eq(schema.courses.userId, user.id),
          eq(schema.courses.code, code),
          eq(schema.courses.title, title),
        ),
      );
    if (!course) {
      [course] = await db
        .insert(schema.courses)
        .values({ userId: user.id, code, title, examType: "final" })
        .returning();
    }
  }

  const [existing] = await db
    .select({ id: schema.papers.id })
    .from(schema.papers)
    .where(and(eq(schema.papers.courseId, course.id), eq(schema.papers.libraryPaperId, lib.id)));
  if (existing) {
    throw new ApiError(409, "This paper is already in that course.", {
      paperId: existing.id,
      courseId: course.id,
    });
  }

  const source = await libraryQuestions(lib.id);
  const [paper] = await db
    .insert(schema.papers)
    .values({
      userId: user.id,
      courseId: course.id,
      ...coursePaperFields(lib),
      libraryPaperId: lib.id,
      status: "ready",
      totalMarks: lib.totalMarks,
      model: lib.model,
      promptVersion: lib.promptVersion,
      errorMessage: lib.legibility === "fair" ? "Some words were hard to read — please review." : null,
    })
    .returning();

  // Tag to the course's syllabus when it has one and the student has a credit left; otherwise the
  // questions arrive untagged and "Re-tag" on the Exam Radar does it later.
  const topics = await listTopics(course.id, user.id);
  let tags = source.map(() => ({ topicId: null, confidence: 0, difficulty: 2 }));
  let tagged = false;
  let note = null;
  if (topics.length < 3) {
    note = "Add your syllabus topics to this course, then use Re-tag on the Exam Radar.";
  } else if ((await creditsUsedToday(user.id)) + AI_COST.retag > dailyLimit()) {
    note = "You're out of AI credits for today, so the questions weren't tagged yet. Use Re-tag tomorrow.";
  } else {
    await assertCredits(user.id, "retag");
    try {
      tags = await tagWithTopics({ db, course, userId: user.id, topics, questions: source });
      tagged = true;
      await recordUsage(user.id, "retag", true);
    } catch (err) {
      if (!(err instanceof AiError)) throw err;
      await recordUsage(user.id, "retag", false);
      note = "The AI couldn't tag the questions right now. Use Re-tag on the Exam Radar later.";
    }
  }

  if (source.length) {
    await db.insert(schema.questions).values(
      source.map((q, i) => ({
        userId: user.id,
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
      })),
    );
  }
  return json({ courseId: course.id, paperId: paper.id, questionCount: source.length, tagged, note }, 201);
});
