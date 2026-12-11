import { and, eq, ilike, isNull, desc, asc, count } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, check } from "@/lib/http";
import { QuestionQuery } from "@/lib/validators";
import { requireUser } from "@/lib/auth";

const PAGE_SIZE = 20;

/** The question bank: every question the student has ever scanned, searchable and paginated. */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const query = check(QuestionQuery, Object.fromEntries(req.nextUrl.searchParams));
  const q = schema.questions;
  const filters = [eq(q.userId, user.id)];
  if (query.courseId) filters.push(eq(q.courseId, query.courseId));
  if (query.paperId) filters.push(eq(q.paperId, query.paperId));
  if (query.type) filters.push(eq(q.questionType, query.type));
  if (query.topicId === "untagged") filters.push(isNull(q.topicId));
  else if (query.topicId) filters.push(eq(q.topicId, query.topicId));
  if (query.q) filters.push(ilike(q.text, `%${query.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`));
  const where = and(...filters);

  const db = await getDb();
  const [[{ total }], rows] = await Promise.all([
    db.select({ total: count() }).from(q).where(where),
    db
      .select({
        id: q.id,
        number: q.number,
        text: q.text,
        marks: q.marks,
        questionType: q.questionType,
        difficulty: q.difficulty,
        topicId: q.topicId,
        tagConfidence: q.tagConfidence,
        reviewed: q.reviewed,
        paperId: q.paperId,
        courseId: q.courseId,
        topicName: schema.topics.name,
        courseCode: schema.courses.code,
        paperYear: schema.papers.year,
        paperTerm: schema.papers.term,
        paperExamType: schema.papers.examType,
        paperUniversity: schema.papers.university,
        paperHeldOn: schema.papers.heldOn,
      })
      .from(q)
      .innerJoin(schema.papers, eq(q.paperId, schema.papers.id))
      .innerJoin(schema.courses, eq(q.courseId, schema.courses.id))
      .leftJoin(schema.topics, eq(q.topicId, schema.topics.id))
      .where(where)
      .orderBy(desc(schema.papers.year), asc(q.paperId), asc(q.position))
      .limit(PAGE_SIZE)
      .offset((query.page - 1) * PAGE_SIZE),
  ]);

  return json({
    questions: rows,
    page: query.page,
    pageSize: PAGE_SIZE,
    total: Number(total),
    pageCount: Math.max(1, Math.ceil(Number(total) / PAGE_SIZE)),
  });
});
