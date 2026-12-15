import { and, eq, desc, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, check, readJson, ApiError } from "@/lib/http";
import { MockCreateInput, uuid } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, comparePapers, paperSource } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { generateMockPaper, writeMarkingGuides, modelUsed, AiError } from "@/lib/ai";
import { loadRadar } from "@/lib/course-data";
import { structureFrom, rankTopics, buildBlueprint, verifyMock } from "@/lib/mock";
import { normaliseGuide } from "@/lib/practice";

export const maxDuration = 60;

const FOCUS_TITLE = { radar: "likely topics", weak: "my weak topics", syllabus: "whole syllabus" };

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const courseId = check(uuid, req.nextUrl.searchParams.get("courseId"));
  await getOwnedCourse(courseId, user.id);
  const db = await getDb();
  const m = schema.mockPapers;
  const mocks = await db
    .select({
      id: m.id,
      title: m.title,
      mode: m.mode,
      focus: m.focus,
      durationMinutes: m.durationMinutes,
      totalMarks: m.totalMarks,
      basedOnLabel: m.basedOnLabel,
      status: m.status,
      score: m.score,
      createdAt: m.createdAt,
      submittedAt: m.submittedAt,
      itemCount: sql`(select count(*) from mock_items i where i.mock_id = "mock_papers"."id")`.mapWith(
        Number,
      ),
    })
    .from(m)
    .where(and(eq(m.courseId, courseId), eq(m.userId, user.id)))
    .orderBy(desc(m.createdAt))
    .limit(50);
  return json({ mocks });
});

async function insertMock(db, paper, items) {
  return db.transaction(async (tx) => {
    const [mock] = await tx.insert(schema.mockPapers).values(paper).returning();
    await tx
      .insert(schema.mockItems)
      .values(items.map((it, position) => ({ ...it, position, mockId: mock.id, userId: paper.userId })));
    return mock;
  });
}

/** A full exam paper generated from the student's Exam Radar, modelled on their latest real paper. */
async function createGenerated(user, input, course) {
  const { topics, papers, questions, radar } = await loadRadar(course.id, user.id);
  if (topics.length < 3)
    throw new ApiError(400, "Add at least 3 syllabus topics before generating a mock paper.");

  const reference = [...papers].sort(comparePapers).at(-1) ?? null;
  const referenceQuestions = reference
    ? questions.filter((q) => q.paperId === reference.id).sort((a, b) => a.position - b.position)
    : [];
  const structure = structureFrom(referenceQuestions);
  const ranked = rankTopics(topics, radar.topics, input.focus);
  const blueprint = buildBlueprint({ structure, rankedTopics: ranked, bank: questions });
  const referenceLabel = reference
    ? `${paperSource(reference)} (${structure.length} questions, ${structure.reduce((s, r) => s + r.marks, 0)} marks)`
    : "a typical 50-mark university final (no paper scanned yet)";
  const bankTexts = questions.map((q) => q.text);

  await assertCredits(user.id, "mock");
  let verified;
  let paperOutput;
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      paperOutput = await generateMockPaper({ course, blueprint, reference: referenceLabel });
      verified = verifyMock(blueprint, paperOutput, bankTexts);
      if (!verified.missing.length && !verified.copied.length) break;
    }
    if (verified.missing.length) throw new AiError("The AI returned an incomplete paper. Please try again.");
    if (verified.copied.length) throw new AiError("The AI repeated past questions. Please try again.");
    await recordUsage(user.id, "mock", true);
  } catch (err) {
    await recordUsage(user.id, "mock", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }

  const db = await getDb();
  return insertMock(
    db,
    {
      userId: user.id,
      courseId: course.id,
      title: `${course.code} mock · ${FOCUS_TITLE[input.focus]}`,
      mode: "generated",
      focus: input.focus,
      durationMinutes: input.durationMinutes,
      totalMarks: verified.items.reduce((s, it) => s + it.marks, 0),
      basedOnPaperId: reference?.id ?? null,
      basedOnLabel: referenceLabel,
      model: modelUsed(paperOutput, "mock"),
    },
    verified.items.map((it) => ({ ...it, source: "generated" })),
  );
}

/** A paper the student builds from their own past questions; the AI writes the marking guides. */
async function createCustom(user, input, course) {
  const db = await getDb();
  const rows = await db
    .select({ q: schema.questions, p: schema.papers })
    .from(schema.questions)
    .innerJoin(schema.papers, eq(schema.questions.paperId, schema.papers.id))
    .where(
      and(
        inArray(schema.questions.id, input.questionIds),
        eq(schema.questions.userId, user.id),
        eq(schema.questions.courseId, course.id),
      ),
    );
  if (rows.length !== input.questionIds.length) {
    throw new ApiError(400, "Some picked questions don't belong to this course.");
  }
  const byId = new Map(rows.map((r) => [r.q.id, r]));
  const picked = input.questionIds.map((id) => byId.get(id));
  const marksOf = (q) => (q.marks && q.marks > 0 ? q.marks : 5);

  await assertCredits(user.id, "mockGuides");
  let guides;
  let result;
  try {
    result = await writeMarkingGuides({
      course,
      items: picked.map(({ q }, i) => ({ index: i + 1, text: q.text, marks: marksOf(q) })),
    });
    guides = new Map(result.guides.map((g) => [g.index, g]));
    if (picked.some((_, i) => !guides.has(i + 1))) {
      throw new AiError("The AI missed some marking guides. Please try again.");
    }
    await recordUsage(user.id, "mockGuides", true);
  } catch (err) {
    await recordUsage(user.id, "mockGuides", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }

  return insertMock(
    db,
    {
      userId: user.id,
      courseId: course.id,
      title: input.title,
      mode: "custom",
      durationMinutes: input.durationMinutes,
      totalMarks: picked.reduce((s, { q }) => s + marksOf(q), 0),
      basedOnLabel: "Your own selection of past questions",
      model: modelUsed(result, "mockGuides"),
    },
    picked.map(({ q, p }, i) => {
      const g = guides.get(i + 1);
      return {
        number: `Q${i + 1}`,
        source: "past",
        sourceQuestionId: q.id,
        sourceLabel: `${paperSource(p)} · ${q.number}`,
        topicId: q.topicId,
        question: q.text,
        questionType: q.questionType,
        marks: marksOf(q),
        markingGuide: {
          points: normaliseGuide(g.markingGuide, marksOf(q)),
          modelAnswer: g.modelAnswer.trim(),
        },
      };
    }),
  );
}

export const POST = route(async (req) => {
  const user = await requireUser(req);
  const input = await readJson(req, MockCreateInput);
  const course = await getOwnedCourse(input.courseId, user.id);
  const mock =
    input.mode === "generated"
      ? await createGenerated(user, input, course)
      : await createCustom(user, input, course);
  return json({ mock }, 201);
});
