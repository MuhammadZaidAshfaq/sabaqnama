import { route, json, idParam } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse } from "@/lib/data";
import { loadRadar } from "@/lib/course-data";

export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const course = await getOwnedCourse(await idParam(ctx), user.id);
  const { radar } = await loadRadar(course.id, user.id);
  return json({ course, radar });
});
