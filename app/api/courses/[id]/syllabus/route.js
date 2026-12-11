import { route, readJson, json, idParam, ApiError } from "@/lib/http";
import { SyllabusInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, saveSyllabusTopics } from "@/lib/data";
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

  const topics = await saveSyllabusTopics(course, user, result.topics, mode);
  return json({ topics, added: topics.length }, 201);
});
