import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedMock, getOwnedCourse } from "@/lib/data";
import { mockView } from "@/lib/mock-view";

export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const mock = await getOwnedMock(await idParam(ctx), user.id);
  const course = await getOwnedCourse(mock.courseId, user.id);
  return json({ ...(await mockView(mock, user.id)), course });
});

export const DELETE = route(async (req, ctx) => {
  const user = await requireUser(req);
  const mock = await getOwnedMock(await idParam(ctx), user.id);
  const db = await getDb();
  await db
    .delete(schema.mockPapers)
    .where(and(eq(schema.mockPapers.id, mock.id), eq(schema.mockPapers.userId, user.id)));
  return json({ ok: true });
});
