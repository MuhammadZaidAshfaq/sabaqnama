import { route, json, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { retagCourse, PipelineError } from "@/lib/pipeline";
import { AiError } from "@/lib/ai";

export const maxDuration = 60;

export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  await assertCredits(user.id, "retag");
  try {
    const result = await retagCourse({ userId: user.id, course });
    if (result.updated) await recordUsage(user.id, "retag", true);
    return json(result);
  } catch (err) {
    if (err instanceof PipelineError) throw new ApiError(400, err.message);
    if (err instanceof AiError) {
      await recordUsage(user.id, "retag", false);
      throw new ApiError(502, err.message);
    }
    throw err;
  }
});
