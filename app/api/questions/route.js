import { and, eq, ilike, isNull, count, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import { getDb, schema } from "@/db";
import { route, json, check } from "@/lib/http";
import { QuestionQuery } from "@/lib/validators";
import { requireUser } from "@/lib/auth";

const PAGE_SIZE = 20;

const escapeLike = (s) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * The question bank: every question the student has, searchable and paginated.
 * Two sources share one list: questions scanned from past papers, and AI practice questions
 * (a course with no scanned papers yet still has a bank).
 */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const query = check(QuestionQuery, Object.fromEntries(req.nextUrl.searchParams));
  const wantPapers = query.source !== "practice";
  // A paper filter only makes sense for scanned questions.
  const wantPractice = query.source !== "papers" && !query.paperId;

  const q = schema.questions;
  const pf = [eq(q.userId, user.id)];
  if (query.courseId) pf.push(eq(q.courseId, query.courseId));
  if (query.paperId) pf.push(eq(q.paperId, query.paperId));
  if (query.type) pf.push(eq(q.questionType, query.type));
  if (query.topicId === "untagged") pf.push(isNull(q.topicId));
  else if (query.topicId) pf.push(eq(q.topicId, query.topicId));
  if (query.q) pf.push(ilike(q.text, escapeLike(query.q)));

  const p = schema.practiceItems;
  const xf = [eq(p.userId, user.id)];
  if (query.courseId) xf.push(eq(p.courseId, query.courseId));
  if (query.type) xf.push(eq(p.questionType, query.type));
  if (query.topicId === "untagged") xf.push(isNull(p.topicId));
  else if (query.topicId) xf.push(eq(p.topicId, query.topicId));
  if (query.q) xf.push(ilike(p.question, escapeLike(query.q)));

  const db = await getDb();

  const paperRows = () =>
    db
      .select({
        kind: sql`'paper'`.as("kind"),
        id: q.id,
        number: q.number,
        text: q.text,
        marks: q.marks,
        questionType: q.questionType,
        topicId: q.topicId,
        tagConfidence: q.tagConfidence,
        reviewed: q.reviewed,
        paperId: q.paperId,
        courseId: q.courseId,
        topicName: sql`${schema.topics.name}`.as("topic_name"),
        courseCode: sql`${schema.courses.code}`.as("course_code"),
        paperYear: schema.papers.year,
        paperTerm: schema.papers.term,
        paperExamType: schema.papers.examType,
        paperUniversity: schema.papers.university,
        paperHeldOn: schema.papers.heldOn,
        position: q.position,
        createdAt: q.createdAt,
      })
      .from(q)
      .innerJoin(schema.papers, eq(q.paperId, schema.papers.id))
      .innerJoin(schema.courses, eq(q.courseId, schema.courses.id))
      .leftJoin(schema.topics, eq(q.topicId, schema.topics.id))
      .where(and(...pf));

  const practiceRows = () =>
    db
      .select({
        kind: sql`'practice'`.as("kind"),
        id: p.id,
        number: sql`null::text`.as("number"),
        text: p.question,
        marks: p.totalMarks,
        questionType: p.questionType,
        topicId: p.topicId,
        tagConfidence: sql`null::real`.as("tag_confidence"),
        reviewed: sql`true`.as("reviewed"),
        paperId: sql`null::uuid`.as("paper_id"),
        courseId: p.courseId,
        topicName: sql`${schema.topics.name}`.as("topic_name"),
        courseCode: sql`${schema.courses.code}`.as("course_code"),
        paperYear: sql`null::integer`.as("year"),
        paperTerm: sql`null::text`.as("term"),
        paperExamType: sql`null::text`.as("exam_type"),
        paperUniversity: sql`null::text`.as("university"),
        paperHeldOn: sql`null::date`.as("held_on"),
        position: sql`0`.as("position"),
        createdAt: p.createdAt,
      })
      .from(p)
      .innerJoin(schema.courses, eq(p.courseId, schema.courses.id))
      .leftJoin(schema.topics, eq(p.topicId, schema.topics.id))
      .where(and(...xf));

  const parts = [wantPapers && paperRows(), wantPractice && practiceRows()].filter(Boolean);
  const counts = [
    wantPapers
      ? db
          .select({ n: count() })
          .from(q)
          .where(and(...pf))
      : null,
    wantPractice
      ? db
          .select({ n: count() })
          .from(p)
          .where(and(...xf))
      : null,
  ];

  // Newest first; a scanned paper's questions share one timestamp, so they stay in paper order.
  // Ordered by output column names, so it reads the same on the union and on a single source.
  const page = (base) =>
    base
      .orderBy(sql`"created_at" desc, "year" desc nulls last, "paper_id", "position", "id"`)
      .limit(PAGE_SIZE)
      .offset((query.page - 1) * PAGE_SIZE);

  const [paperCount, practiceCount, rows] = await Promise.all([
    counts[0] ?? [{ n: 0 }],
    counts[1] ?? [{ n: 0 }],
    parts.length === 2
      ? page(unionAll(parts[0], parts[1]))
      : page(db.select().from(parts[0].as("bank")).$dynamic()),
  ]);

  const total = Number(paperCount[0].n) + Number(practiceCount[0].n);
  return json({
    questions: rows.map(({ position: _p, createdAt: _c, ...r }) => ({
      ...r,
      marks: r.marks == null ? null : Number(r.marks),
    })),
    page: query.page,
    pageSize: PAGE_SIZE,
    total,
    counts: { papers: Number(paperCount[0].n), practice: Number(practiceCount[0].n) },
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  });
});
