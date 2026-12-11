import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedMock } from "@/lib/data";
import { mockView } from "@/lib/mock-view";

/** Starts the clock. The start time is stored on the server, so refreshing doesn't reset it. */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  let mock = await getOwnedMock(await idParam(ctx), user.id);
  if (mock.status === "submitted")
    throw new ApiError(400, "This test is already submitted. Use Retake to sit it again.");
  if (mock.status === "ready") {
    const db = await getDb();
    [mock] = await db
      .update(schema.mockPapers)
      .set({ status: "in_progress", startedAt: new Date() })
      .where(eq(schema.mockPapers.id, mock.id))
      .returning();
  }
  return json(await mockView(mock, user.id));
});
