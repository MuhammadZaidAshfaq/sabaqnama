import { and, eq, asc, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, readJson, ApiError } from "@/lib/http";
import { PaperPatch } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedPaper, getOwnedCourse, listTopics, paperLabel, paperSource } from "@/lib/data";
import { deleteFiles } from "@/lib/storage";

export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getOwnedPaper(await idParam(ctx), user.id);
  const db = await getDb();
  const [course, topics, questions] = await Promise.all([
    getOwnedCourse(paper.courseId, user.id),
    listTopics(paper.courseId, user.id),
    db
      .select()
      .from(schema.questions)
      .where(and(eq(schema.questions.paperId, paper.id), eq(schema.questions.userId, user.id)))
      .orderBy(asc(schema.questions.position)),
  ]);
  const { files, ...rest } = paper;
  return json({
    paper: { ...rest, pageCount: files.length, label: paperLabel(paper), source: paperSource(paper) },
    course,
    topics,
    questions,
  });
});

export const PATCH = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getOwnedPaper(await idParam(ctx), user.id);
  const input = await readJson(req, PaperPatch);
  const db = await getDb();
  const [clash] = await db
    .select({ id: schema.papers.id })
    .from(schema.papers)
    .where(
      and(
        eq(schema.papers.courseId, paper.courseId),
        eq(schema.papers.year, input.year),
        eq(schema.papers.term, input.term),
        eq(schema.papers.examType, input.examType),
        sql`${schema.papers.university} is not distinct from ${input.university}`,
        ne(schema.papers.id, paper.id),
      ),
    );
  if (clash) throw new ApiError(409, `This course already has ${paperSource(input)}.`);
  const [updated] = await db
    .update(schema.papers)
    .set(input)
    .where(and(eq(schema.papers.id, paper.id), eq(schema.papers.userId, user.id)))
    .returning();
  const { files, ...rest } = updated;
  return json({
    paper: { ...rest, pageCount: files.length, label: paperLabel(updated), source: paperSource(updated) },
  });
});

export const DELETE = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getOwnedPaper(await idParam(ctx), user.id);
  const db = await getDb();
  await db
    .delete(schema.papers)
    .where(and(eq(schema.papers.id, paper.id), eq(schema.papers.userId, user.id)));
  await deleteFiles(paper.files.map((f) => f.key)).catch((e) => console.error("[papers] file cleanup", e));
  return json({ ok: true });
});
