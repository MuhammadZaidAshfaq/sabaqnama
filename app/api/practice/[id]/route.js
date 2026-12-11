import { and, eq, desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedPractice, getOwnedCourse } from "@/lib/data";

export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const item = await getOwnedPractice(await idParam(ctx), user.id);
  const db = await getDb();
  const [course, topicRows, attempts] = await Promise.all([
    getOwnedCourse(item.courseId, user.id),
    item.topicId
      ? db.select().from(schema.topics).where(eq(schema.topics.id, item.topicId))
      : Promise.resolve([]),
    db
      .select()
      .from(schema.attempts)
      .where(and(eq(schema.attempts.practiceId, item.id), eq(schema.attempts.userId, user.id)))
      .orderBy(desc(schema.attempts.createdAt)),
  ]);
  return json({ item, course, topic: topicRows[0] ?? null, attempts });
});

export const DELETE = route(async (req, ctx) => {
  const user = await requireUser(req);
  const item = await getOwnedPractice(await idParam(ctx), user.id);
  const db = await getDb();
  await db
    .delete(schema.practiceItems)
    .where(and(eq(schema.practiceItems.id, item.id), eq(schema.practiceItems.userId, user.id)));
  return json({ ok: true });
});
