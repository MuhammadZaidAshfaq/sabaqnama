import { getDb } from "@/db";
import { route, json } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { createSampleCourse } from "@/lib/seed";

/** Adds the labelled sample course (no AI calls, no credits used). */
export const POST = route(async (req) => {
  const user = await requireUser(req);
  const db = await getDb();
  const result = await createSampleCourse(db, user.id);
  return json(
    { courseId: result.id, alreadyExisted: result.alreadyExisted },
    result.alreadyExisted ? 200 : 201,
  );
});
