import { eq, desc, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json } from "@/lib/http";
import { CourseInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const db = await getDb();
  const c = schema.courses;
  const courses = await db
    .select({
      id: c.id,
      code: c.code,
      title: c.title,
      instructor: c.instructor,
      examType: c.examType,
      examDate: c.examDate,
      isSample: c.isSample,
      level: c.level,
      classGrade: c.classGrade,
      groupId: c.groupId,
      boardId: c.boardId,
      subjectId: c.subjectId,
      university: c.university,
      degree: c.degree,
      createdAt: c.createdAt,
      topicCount: sql`(select count(*) from topics t where t.course_id = "courses"."id")`.mapWith(Number),
      paperCount:
        sql`(select count(*) from papers p where p.course_id = "courses"."id" and p.status = 'ready')`.mapWith(
          Number,
        ),
      questionCount: sql`(select count(*) from questions q where q.course_id = "courses"."id")`.mapWith(
        Number,
      ),
    })
    .from(c)
    .where(eq(c.userId, user.id))
    .orderBy(desc(c.createdAt));
  return json({ courses });
});

export const POST = route(async (req) => {
  const user = await requireUser(req);
  const input = await readJson(req, CourseInput);
  const db = await getDb();
  const [course] = await db
    .insert(schema.courses)
    .values({ ...input, code: input.code.toUpperCase(), userId: user.id })
    .returning();
  return json({ course }, 201);
});
