import { and, eq, ne, desc, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, check, ApiError } from "@/lib/http";
import { PaperMeta, uuid } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, listTopics, paperSource } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { saveFile, deleteFiles } from "@/lib/storage";
import { readPaperFiles } from "@/lib/paper-files";
import { processPaper, PipelineError } from "@/lib/pipeline";
import { AiError } from "@/lib/ai";

export const maxDuration = 60;

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const courseId = check(uuid, req.nextUrl.searchParams.get("courseId"));
  await getOwnedCourse(courseId, user.id);
  const db = await getDb();
  const p = schema.papers;
  const papers = await db
    .select({
      id: p.id,
      examType: p.examType,
      term: p.term,
      year: p.year,
      university: p.university,
      heldOn: p.heldOn,
      status: p.status,
      errorMessage: p.errorMessage,
      totalMarks: p.totalMarks,
      pageCount: sql`jsonb_array_length(${p.files})`.mapWith(Number),
      questionCount: sql`(select count(*) from questions q where q.paper_id = "papers"."id")`.mapWith(Number),
      createdAt: p.createdAt,
    })
    .from(p)
    .where(and(eq(p.courseId, courseId), eq(p.userId, user.id)))
    .orderBy(desc(p.year), desc(p.createdAt));
  return json({ papers });
});

/** The core AI workflow, steps 1–7 (guide §12). */
export const POST = route(async (req) => {
  const user = await requireUser(req); // 2. auth

  let form;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Send the paper as a file upload.");
  }
  const meta = check(PaperMeta, {
    courseId: form.get("courseId"),
    examType: form.get("examType"),
    term: form.get("term"),
    year: form.get("year"),
    // a paper without a university is assumed to be from the student's own (profile) university
    university: form.get("university") || user.university || null,
    heldOn: form.get("heldOn") || null,
  });
  const course = await getOwnedCourse(meta.courseId, user.id);
  if ((await listTopics(course.id, user.id)).length < 3) {
    throw new ApiError(400, "Add at least 3 syllabus topics to this course before scanning papers.");
  }
  const files = await readPaperFiles(form); // 2. validate type, size, signature

  const db = await getDb();
  const [duplicate] = await db
    .select({ id: schema.papers.id })
    .from(schema.papers)
    .where(
      and(
        eq(schema.papers.courseId, course.id),
        eq(schema.papers.userId, user.id),
        eq(schema.papers.year, meta.year),
        eq(schema.papers.term, meta.term),
        eq(schema.papers.examType, meta.examType),
        sql`${schema.papers.university} is not distinct from ${meta.university}`,
        ne(schema.papers.status, "failed"),
      ),
    );
  if (duplicate) throw new ApiError(409, `You already added ${paperSource(meta)} for this course.`);

  await assertCredits(user.id, "paper"); // 2. daily limit, before spending money

  const [paper] = await db
    .insert(schema.papers)
    .values({
      userId: user.id,
      courseId: course.id,
      examType: meta.examType,
      term: meta.term,
      year: meta.year,
      university: meta.university,
      heldOn: meta.heldOn,
    })
    .returning();

  const stored = [];
  try {
    for (const [i, f] of files.entries()) {
      stored.push(
        await saveFile(`papers/${user.id}/${paper.id}/page-${i + 1}.${f.ext}`, f.buffer, f.contentType),
      );
    }
    await db.update(schema.papers).set({ files: stored }).where(eq(schema.papers.id, paper.id));

    const result = await processPaper({ userId: user.id, course, paper, files }); // 3–6
    await recordUsage(user.id, "paper", true);
    const [ready] = await db.select().from(schema.papers).where(eq(schema.papers.id, paper.id));
    return json({ paper: ready, ...result }, 201); // 7. present
  } catch (err) {
    if (err instanceof PipelineError) {
      // The AI ran but the upload was unusable: remove it so the student can re-upload.
      await recordUsage(user.id, "paper", true);
      await db.delete(schema.papers).where(eq(schema.papers.id, paper.id));
      await deleteFiles(stored.map((s) => s.key)).catch(() => {});
      throw new ApiError(422, err.message);
    }
    const message =
      err instanceof AiError ? err.message : "We couldn't process this paper. Please try again.";
    if (!(err instanceof AiError)) console.error("[papers] processing failed:", err);
    await recordUsage(user.id, "paper", false);
    await db
      .update(schema.papers)
      .set({ status: "failed", errorMessage: message })
      .where(eq(schema.papers.id, paper.id));
    throw new ApiError(502, message, { paperId: paper.id });
  }
});
