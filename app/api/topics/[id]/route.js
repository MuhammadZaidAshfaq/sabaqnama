import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json, idParam } from "@/lib/http";
import { TopicInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedTopic } from "@/lib/data";

export const PATCH = route(async (req, ctx) => {
  const user = await requireUser(req);
  const topic = await getOwnedTopic(await idParam(ctx), user.id);
  const input = await readJson(req, TopicInput);
  const db = await getDb();
  const [updated] = await db
    .update(schema.topics)
    .set(input)
    .where(and(eq(schema.topics.id, topic.id), eq(schema.topics.userId, user.id)))
    .returning();
  return json({ topic: updated });
});

/** Questions tagged with a deleted topic become "untagged" (ON DELETE SET NULL). */
export const DELETE = route(async (req, ctx) => {
  const user = await requireUser(req);
  const topic = await getOwnedTopic(await idParam(ctx), user.id);
  const db = await getDb();
  await db
    .delete(schema.topics)
    .where(and(eq(schema.topics.id, topic.id), eq(schema.topics.userId, user.id)));
  return json({ ok: true });
});
