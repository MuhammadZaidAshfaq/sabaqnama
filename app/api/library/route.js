import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, check, ApiError } from "@/lib/http";
import { LibraryMeta, LibraryQuery } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { assertCredits, recordUsage } from "@/lib/limits";
import { saveFile, deleteFiles } from "@/lib/storage";
import { readPaperFiles } from "@/lib/paper-files";
import { cleanExtraction, PipelineError } from "@/lib/pipeline";
import { extractQuestions, modelUsed, AiError } from "@/lib/ai";
import { PROMPT_VERSION } from "@/lib/prompts";
import { isCambridge, slotLabel, subjectInfo, validateSlot } from "@/lib/catalog";
import { librarySummary, libraryGrid, findSharedDuplicate, findSimilarSharedPaper } from "@/lib/library";

export const maxDuration = 60;

/**
 * Without subjectId: the subject list with paper counts.
 * With subjectId: the year × session grid for that subject.
 */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const q = check(LibraryQuery, Object.fromEntries(req.nextUrl.searchParams));
  const board = !isCambridge(q.level);
  if (board && (!q.classGrade || !q.boardId)) throw new ApiError(400, "Choose a class and a board.");
  if (!q.subjectId) return json({ subjects: await librarySummary(q, user.id) });

  const problem = validateSlot({
    ...q,
    classGrade: board ? q.classGrade : null,
    boardId: board ? q.boardId : null,
    year: new Date().getFullYear(),
    session: board ? "supplementary" : "november",
  });
  if (problem) throw new ApiError(400, problem);
  return json({ subject: subjectInfo(q.level, q.subjectId), grid: await libraryGrid(q, user.id) });
});

class DuplicatePaperError extends Error {
  constructor(paperId) {
    super("duplicate paper");
    this.paperId = paperId;
  }
}

/**
 * Adds a paper to the library: validate the slot against the catalog → files → duplicate slot check →
 * credits → one AI extraction call → same-questions check → verified questions saved. Board papers are shared;
 * Cambridge papers stay private (Cambridge doesn't allow its papers to be republished).
 */
export const POST = route(async (req) => {
  const user = await requireUser(req);
  let form;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Send the paper as a file upload.");
  }
  const meta = check(LibraryMeta, {
    level: form.get("level"),
    classGrade: form.get("classGrade"),
    subjectId: form.get("subjectId"),
    boardId: form.get("boardId"),
    year: form.get("year"),
    session: form.get("session"),
    paperCode: form.get("paperCode") ?? "",
  });
  const files = await readPaperFiles(form);
  const visibility = isCambridge(meta.level) ? "private" : "shared";

  if (visibility === "shared") {
    const dup = await findSharedDuplicate(meta);
    if (dup) {
      throw new ApiError(409, `${slotLabel(meta)} is already in the library.`, { paperId: dup.id });
    }
  }
  await assertCredits(user.id, "library");

  const db = await getDb();
  const [paper] = await db
    .insert(schema.libraryPapers)
    .values({ ...meta, uploaderId: user.id, visibility })
    .returning();

  const stored = [];
  const discard = async () => {
    await db.delete(schema.libraryPapers).where(eq(schema.libraryPapers.id, paper.id));
    await deleteFiles(stored.map((s) => s.key)).catch(() => {});
  };
  try {
    for (const [i, f] of files.entries()) {
      stored.push(await saveFile(`library/${paper.id}/page-${i + 1}.${f.ext}`, f.buffer, f.contentType));
    }
    const label = slotLabel(meta);
    const raw = await extractQuestions(files, {
      code: subjectInfo(meta.level, meta.subjectId).code,
      title: label,
    });
    const extraction = cleanExtraction(raw);
    if (visibility === "shared") {
      // Same questions as a paper already shared under another year, session or code?
      const same = await findSimilarSharedPaper(
        meta,
        extraction.questions.map((q) => q.text),
      );
      if (same) throw new DuplicatePaperError(same.id);
    }
    const rows = extraction.questions.map((q, i) => ({
      libraryPaperId: paper.id,
      number: q.number,
      text: q.text,
      marks: q.marks,
      questionType: q.questionType,
      position: i,
    }));
    const totalMarks = rows.reduce((s, r) => s + (r.marks ?? 0), 0) || null;
    await db.transaction(async (tx) => {
      await tx.insert(schema.libraryQuestions).values(rows);
      await tx
        .update(schema.libraryPapers)
        .set({
          status: "ready",
          files: stored,
          questionCount: rows.length,
          totalMarks,
          legibility: extraction.legibility,
          model: modelUsed(raw, "extract"),
          promptVersion: PROMPT_VERSION,
        })
        .where(eq(schema.libraryPapers.id, paper.id));
    });
    await recordUsage(user.id, "library", true);
    return json({ paper: { id: paper.id, label, visibility }, count: rows.length }, 201);
  } catch (err) {
    await discard();
    if (err instanceof DuplicatePaperError) {
      await recordUsage(user.id, "library", true);
      throw new ApiError(409, "This paper’s questions match a paper already in the library.", {
        paperId: err.paperId,
      });
    }
    if (err instanceof PipelineError) {
      await recordUsage(user.id, "library", true);
      throw new ApiError(422, err.message);
    }
    await recordUsage(user.id, "library", false);
    if (err instanceof AiError) throw new ApiError(502, `${err.message} Nothing was added.`);
    throw err;
  }
});
