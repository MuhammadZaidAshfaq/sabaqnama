import "server-only";
import { and, eq } from "drizzle-orm";
import { schema } from "@/db";
import { ApiError } from "@/lib/http";

/** Saves answers for items that belong to this mock; any other item id is rejected. */
export async function saveAnswers(db, mock, userId, answers) {
  if (!answers.length) return;
  const items = await db
    .select({ id: schema.mockItems.id })
    .from(schema.mockItems)
    .where(and(eq(schema.mockItems.mockId, mock.id), eq(schema.mockItems.userId, userId)));
  const valid = new Set(items.map((i) => i.id));
  if (answers.some((a) => !valid.has(a.itemId)))
    throw new ApiError(400, "An answer doesn't belong to this test.");
  await db.transaction(async (tx) => {
    for (const a of answers) {
      await tx.update(schema.mockItems).set({ answer: a.answer }).where(eq(schema.mockItems.id, a.itemId));
    }
  });
}
