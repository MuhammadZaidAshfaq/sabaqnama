import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json, ApiError } from "@/lib/http";
import { PasswordInput } from "@/lib/validators";
import { requireUser, verifyPassword, hashPassword } from "@/lib/auth";

export const PATCH = route(async (req) => {
  const user = await requireUser(req);
  const { currentPassword, newPassword } = await readJson(req, PasswordInput);
  const db = await getDb();
  const [row] = await db.select().from(schema.users).where(eq(schema.users.id, user.id));
  if (!(await verifyPassword(currentPassword, row.passwordHash))) {
    throw new ApiError(400, "Your current password is incorrect.");
  }
  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(newPassword) })
    .where(eq(schema.users.id, user.id));
  return json({ ok: true });
});
