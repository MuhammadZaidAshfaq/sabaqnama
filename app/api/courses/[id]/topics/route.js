import { getDb, schema } from "@/db";
import { route, readJson, json, idParam, ApiError } from "@/lib/http";
import { TopicInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, listTopics } from "@/lib/data";

const MAX_TOPICS = 30;

export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  return json({ topics: await listTopics(course.id, user.id) });
});

export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  const input = await readJson(req, TopicInput);
  const existing = await listTopics(course.id, user.id);
  if (existing.length >= MAX_TOPICS)
    throw new ApiError(400, `A course can have at most ${MAX_TOPICS} topics.`);
  if (existing.some((t) => t.name.toLowerCase() === input.name.toLowerCase())) {
    throw new ApiError(409, "This course already has a topic with that name.");
  }
  const db = await getDb();
  const [topic] = await db
    .insert(schema.topics)
    .values({ ...input, courseId: course.id, userId: user.id, position: existing.length })
    .returning();
  return json({ topic }, 201);
});
