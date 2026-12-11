import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json, ApiError } from "@/lib/http";
import { RegisterInput } from "@/lib/validators";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export const POST = route(async (req) => {
  const input = await readJson(req, RegisterInput);
  const db = await getDb();
  const [existing] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, input.email));
  if (existing) throw new ApiError(409, "An account with this email already exists. Try logging in.");

  const [user] = await db
    .insert(schema.users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      studyLevel: input.studyLevel,
      university: input.university,
      program: input.program,
      boardId: input.boardId,
      classGrade: input.classGrade,
      groupId: input.groupId,
    })
    .returning({ id: schema.users.id, name: schema.users.name, email: schema.users.email });

  return setSessionCookie(json({ user }, 201), user.id);
});
