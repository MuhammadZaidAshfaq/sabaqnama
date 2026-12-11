import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, idParam, readJson, ApiError } from "@/lib/http";
import { LibraryReportInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getVisibleLibraryPaper, HIDE_AFTER_REPORTS } from "@/lib/library";

/** One report per student per paper. A shared paper is hidden after 3 students report it. */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getVisibleLibraryPaper(await idParam(ctx), user.id);
  const { reason } = await readJson(req, LibraryReportInput);
  if (paper.uploaderId === user.id) throw new ApiError(400, "You can delete your own paper instead.");
  if (paper.visibility !== "shared") throw new ApiError(400, "Only shared papers can be reported.");

  const db = await getDb();
  const inserted = await db
    .insert(schema.libraryReports)
    .values({ libraryPaperId: paper.id, userId: user.id, reason })
    .onConflictDoNothing()
    .returning({ id: schema.libraryReports.id });
  if (inserted.length === 0) throw new ApiError(409, "You've already reported this paper.");

  const [updated] = await db
    .update(schema.libraryPapers)
    .set({
      reportCount: sql`${schema.libraryPapers.reportCount} + 1`,
      hidden: sql`${schema.libraryPapers.reportCount} + 1 >= ${HIDE_AFTER_REPORTS}`,
    })
    .where(eq(schema.libraryPapers.id, paper.id))
    .returning({ hidden: schema.libraryPapers.hidden });
  return json({ ok: true, hidden: updated.hidden }, 201);
});
