import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedPaper, getOwnedCourse } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { readFile } from "@/lib/storage";
import { processPaper, PipelineError } from "@/lib/pipeline";
import { AiError } from "@/lib/ai";

export const maxDuration = 60;

/** Re-runs the pipeline on a paper whose first attempt failed (e.g. the AI was down). */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getOwnedPaper(await idParam(ctx), user.id);
  if (paper.status !== "failed") throw new ApiError(400, "Only papers that failed can be retried.");
  const course = await getOwnedCourse(paper.courseId, user.id);
  await assertCredits(user.id, "paper");

  const files = [];
  for (const f of paper.files) {
    const buffer = await readFile(f.key);
    if (!buffer)
      throw new ApiError(
        410,
        "The uploaded files are no longer available. Delete this paper and upload again.",
      );
    files.push({ buffer, contentType: f.contentType });
  }
  if (files.length === 0) throw new ApiError(410, "This paper has no files. Delete it and upload again.");

  const db = await getDb();
  await db
    .update(schema.papers)
    .set({ status: "processing", errorMessage: null })
    .where(eq(schema.papers.id, paper.id));
  try {
    const result = await processPaper({ userId: user.id, course, paper, files });
    await recordUsage(user.id, "paper", true);
    return json(result);
  } catch (err) {
    const known = err instanceof PipelineError || err instanceof AiError;
    if (!known) console.error("[papers/retry]", err);
    await recordUsage(user.id, "paper", err instanceof PipelineError);
    const message = known ? err.message : "We couldn't process this paper. Please try again.";
    await db
      .update(schema.papers)
      .set({ status: "failed", errorMessage: message })
      .where(eq(schema.papers.id, paper.id));
    throw new ApiError(err instanceof PipelineError ? 422 : 502, message);
  }
});
