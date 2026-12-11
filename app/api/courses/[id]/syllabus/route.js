import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json, idParam, ApiError } from "@/lib/http";
import { SyllabusInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, listTopics } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { extractTopics, AiError } from "@/lib/ai";

export const maxDuration = 60;

/** Course outline text → AI → verified topic list, saved to the course. */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  const { outline, mode } = await readJson(req, SyllabusInput);
  await assertCredits(user.id, "syllabus");

  let result;
  try {
    result = await extractTopics(outline);
    await recordUsage(user.id, "syllabus", true);
  } catch (err) {
    await recordUsage(user.id, "syllabus", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }

  // Verify: trim, drop duplicates (case-insensitive) and anything already in the course.
  const existing = mode === "append" ? await listTopics(course.id, user.id) : [];
  const seen = new Set(existing.map((t) => t.name.toLowerCase()));
  const fresh = [];
  for (const t of result.topics) {
    const name = t.name
      .replace(/^(week|lecture|unit|chapter|module)\s*[\d\-–]+\s*[:.\-–]\s*/i, "") // "Week 3: A*" → "A*"
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
    if (name.length < 2 || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    fresh.push({ name, description: t.description.trim().slice(0, 240) || null });
  }
  if (fresh.length === 0) throw new ApiError(422, "No new topics were found in that outline.");

  const db = await getDb();
  const topics = await db.transaction(async (tx) => {
    if (mode === "replace") {
      await tx
        .delete(schema.topics)
        .where(and(eq(schema.topics.courseId, course.id), eq(schema.topics.userId, user.id)));
    }
    return tx
      .insert(schema.topics)
      .values(
        fresh.slice(0, 30 - existing.length).map((t, i) => ({
          ...t,
          courseId: course.id,
          userId: user.id,
          position: existing.length + i,
        })),
      )
      .returning();
  });
  return json({ topics, added: topics.length }, 201);
});
