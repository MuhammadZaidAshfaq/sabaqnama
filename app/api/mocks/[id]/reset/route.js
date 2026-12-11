import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedMock } from "@/lib/data";
import { mockView } from "@/lib/mock-view";

/** Retake: clears answers and marks so the same paper can be sat again (no AI call). */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  let mock = await getOwnedMock(await idParam(ctx), user.id);
  if (mock.status === "ready") throw new ApiError(400, "This test hasn't been started yet.");
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(schema.mockItems)
      .set({ answer: "", awarded: null, feedback: null })
      .where(eq(schema.mockItems.mockId, mock.id));
    [mock] = await tx
      .update(schema.mockPapers)
      .set({ status: "ready", startedAt: null, submittedAt: null, score: null, summary: null })
      .where(eq(schema.mockPapers.id, mock.id))
      .returning();
  });
  return json(await mockView(mock, user.id));
});
