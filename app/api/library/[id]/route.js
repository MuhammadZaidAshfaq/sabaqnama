import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { deleteFiles } from "@/lib/storage";
import { BOARD_BY_ID, subjectInfo } from "@/lib/catalog";
import { getVisibleLibraryPaper, libraryPaperView, libraryQuestions } from "@/lib/library";

export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getVisibleLibraryPaper(await idParam(ctx), user.id);
  const db = await getDb();
  const [report] = await db
    .select({ id: schema.libraryReports.id })
    .from(schema.libraryReports)
    .where(
      and(eq(schema.libraryReports.libraryPaperId, paper.id), eq(schema.libraryReports.userId, user.id)),
    );
  return json({
    paper: { ...libraryPaperView(paper, user.id), reported: Boolean(report) },
    subject: subjectInfo(paper.level, paper.subjectId),
    board: paper.boardId ? BOARD_BY_ID[paper.boardId] : null,
    questions: await libraryQuestions(paper.id),
  });
});

/** Only the student who added a paper can remove it. Copies in courses keep their questions. */
export const DELETE = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getVisibleLibraryPaper(await idParam(ctx), user.id);
  if (paper.uploaderId !== user.id)
    throw new ApiError(403, "Only the student who added this paper can delete it.");
  const db = await getDb();
  await db.delete(schema.libraryPapers).where(eq(schema.libraryPapers.id, paper.id));
  await deleteFiles(paper.files.map((f) => f.key)).catch(() => {});
  return json({ ok: true });
});
