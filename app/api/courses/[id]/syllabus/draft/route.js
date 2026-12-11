import { route, readJson, json, idParam, ApiError } from "@/lib/http";
import { SyllabusDraftInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse, saveSyllabusTopics } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { draftSyllabus, AiError } from "@/lib/ai";
import { subjectLabelFor } from "@/lib/catalog";

export const maxDuration = 60;

/**
 * "I don't have an outline to paste": draft one from the AI's own knowledge of the course's real
 * curriculum (built from the course's level/class/board/subject or university/degree), then run
 * it through the same verify-and-save path as a pasted outline.
 */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  const { mode } = await readJson(req, SyllabusDraftInput);
  await assertCredits(user.id, "draftSyllabus");

  let result;
  try {
    result = await draftSyllabus(subjectLabelFor(course));
    await recordUsage(user.id, "draftSyllabus", true);
  } catch (err) {
    await recordUsage(user.id, "draftSyllabus", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }

  const topics = await saveSyllabusTopics(course, user, result.topics, mode);
  return json({ topics, added: topics.length }, 201);
});
