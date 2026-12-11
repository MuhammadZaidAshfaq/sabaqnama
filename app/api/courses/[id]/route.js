import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json, idParam } from "@/lib/http";
import { CourseInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, listTopics } from "@/lib/data";
import { deleteFiles } from "@/lib/storage";

export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  return json({ course, topics: await listTopics(course.id, user.id) });
});

export const PATCH = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  const input = await readJson(req, CourseInput);
  const db = await getDb();
  const [updated] = await db
    .update(schema.courses)
    .set({ ...input, code: input.code.toUpperCase(), updatedAt: new Date() })
    .where(and(eq(schema.courses.id, course.id), eq(schema.courses.userId, user.id)))
    .returning();
  return json({ course: updated });
});

export const DELETE = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  const db = await getDb();
  const papers = await db
    .select({ files: schema.papers.files })
    .from(schema.papers)
    .where(eq(schema.papers.courseId, course.id));
  await db
    .delete(schema.courses)
    .where(and(eq(schema.courses.id, course.id), eq(schema.courses.userId, user.id)));
  const keys = papers.flatMap((p) => p.files.map((f) => f.key));
  if (keys.length) await deleteFiles(keys).catch((e) => console.error("[courses] file cleanup", e));
  return json({ ok: true });
});
