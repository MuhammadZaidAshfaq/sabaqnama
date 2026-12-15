import { route, json, idParam } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { loadWrapped } from "@/lib/wrapped-data";

/** Exam Wrapped numbers for one course (no AI: counts and averages over the student's rows). */
export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  return json(await loadWrapped(user.id, await idParam(ctx)));
});
