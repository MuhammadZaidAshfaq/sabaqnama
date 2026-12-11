import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json } from "@/lib/http";
import { ProfileInput } from "@/lib/validators";
import { requireUser, clearSessionCookie } from "@/lib/auth";
import { deleteFiles } from "@/lib/storage";

export const PATCH = route(async (req) => {
  const user = await requireUser(req);
  const input = await readJson(req, ProfileInput);
  const db = await getDb();
  const [updated] = await db.update(schema.users).set(input).where(eq(schema.users.id, user.id)).returning({
    id: schema.users.id,
    name: schema.users.name,
    email: schema.users.email,
    studyLevel: schema.users.studyLevel,
    university: schema.users.university,
    program: schema.users.program,
    boardId: schema.users.boardId,
    classGrade: schema.users.classGrade,
    groupId: schema.users.groupId,
    feedbackLanguage: schema.users.feedbackLanguage,
  });
  return json({ user: updated });
});

/** Deletes the account and everything in it (papers, questions, practice, files). */
export const DELETE = route(async (req) => {
  const user = await requireUser(req);
  const db = await getDb();
  const papers = await db
    .select({ files: schema.papers.files })
    .from(schema.papers)
    .where(eq(schema.papers.userId, user.id));
  // Private (Cambridge) library papers go with the account; shared board papers stay in the
  // library without an uploader, so other students keep them.
  const privateLibrary = await db
    .delete(schema.libraryPapers)
    .where(and(eq(schema.libraryPapers.uploaderId, user.id), eq(schema.libraryPapers.visibility, "private")))
    .returning({ files: schema.libraryPapers.files });
  const keys = [...papers, ...privateLibrary].flatMap((p) => p.files.map((f) => f.key));
  await db.delete(schema.users).where(eq(schema.users.id, user.id)); // cascades to all rows
  if (keys.length) await deleteFiles(keys).catch((e) => console.error("[profile] file cleanup", e));
  return clearSessionCookie(json({ ok: true }));
});
