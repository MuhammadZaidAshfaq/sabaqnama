import "server-only";
import { and, eq, or, sql, asc, isNull, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ApiError } from "@/lib/http";
import { findContentDuplicate } from "@/lib/similarity";
import {
  isCambridge,
  libraryYears,
  sessionsFor,
  slotStatus,
  subjectsFor,
  slotLabel,
  sourceName,
  sessionInfo,
} from "@/lib/catalog";

/** Hidden after this many different students report a shared paper. */
export const HIDE_AFTER_REPORTS = 3;

const L = schema.libraryPapers;

/** Rows a student may see: shared and not hidden, or their own. */
function visibleTo(userId) {
  return or(and(eq(L.visibility, "shared"), eq(L.hidden, false)), eq(L.uploaderId, userId));
}

export async function getVisibleLibraryPaper(id, userId) {
  const db = await getDb();
  const [paper] = await db
    .select()
    .from(L)
    .where(and(eq(L.id, id), eq(L.status, "ready"), visibleTo(userId)));
  if (!paper) throw new ApiError(404, "Paper not found.");
  return paper;
}

export function libraryPaperView(p, userId) {
  return {
    id: p.id,
    level: p.level,
    classGrade: p.classGrade,
    subjectId: p.subjectId,
    boardId: p.boardId,
    year: p.year,
    session: p.session,
    paperCode: p.paperCode,
    visibility: p.visibility,
    hidden: p.hidden,
    questionCount: p.questionCount,
    totalMarks: p.totalMarks,
    pageCount: Array.isArray(p.files) ? p.files.length : 0,
    legibility: p.legibility,
    createdAt: p.createdAt,
    label: slotLabel(p),
    source: sourceName(p),
    mine: p.uploaderId === userId,
  };
}

/** The same slot already in the shared library (ignoring the paper itself). */
export async function findSharedDuplicate(meta) {
  const db = await getDb();
  const [dup] = await db
    .select({ id: L.id })
    .from(L)
    .where(
      and(
        eq(L.visibility, "shared"),
        eq(L.hidden, false),
        eq(L.level, meta.level),
        eq(L.subjectId, meta.subjectId),
        sql`${L.boardId} is not distinct from ${meta.boardId}`,
        sql`${L.classGrade} is not distinct from ${meta.classGrade}`,
        eq(L.year, meta.year),
        eq(L.session, meta.session),
        sql`lower(${L.paperCode}) = lower(${meta.paperCode})`,
      ),
    );
  return dup ?? null;
}

/**
 * Counts per subject for one class + board (board levels) or for the student (Cambridge).
 * Used for the subject list.
 */
export async function librarySummary({ level, classGrade, boardId }, userId) {
  const db = await getDb();
  const where = [eq(L.level, level), eq(L.status, "ready"), visibleTo(userId)];
  if (!isCambridge(level)) {
    if (classGrade) where.push(eq(L.classGrade, classGrade));
    if (boardId) where.push(eq(L.boardId, boardId));
  }
  const rows = await db
    .select({ subjectId: L.subjectId, count: sql`count(*)`.mapWith(Number) })
    .from(L)
    .where(and(...where))
    .groupBy(L.subjectId);
  const counts = Object.fromEntries(rows.map((r) => [r.subjectId, r.count]));
  return subjectsFor(level, { boardId }).map((s) => ({ ...s, paperCount: counts[s.id] ?? 0 }));
}

/** Year × session grid for one subject, with every paper in each slot and why empty slots are empty. */
export async function libraryGrid({ level, classGrade, boardId, subjectId }, userId) {
  const db = await getDb();
  const where = [eq(L.level, level), eq(L.subjectId, subjectId), eq(L.status, "ready"), visibleTo(userId)];
  if (isCambridge(level)) where.push(isNull(L.boardId));
  else where.push(eq(L.classGrade, classGrade), eq(L.boardId, boardId));
  const papers = await db
    .select()
    .from(L)
    .where(and(...where))
    .orderBy(asc(L.paperCode), asc(L.createdAt));

  const sessions = sessionsFor(level);
  const years = libraryYears();
  const rows = years.map((year) => ({
    year,
    cells: sessions.map((s) => {
      const slot = slotStatus({ level, classGrade, subjectId, boardId, year, session: s.id });
      return {
        session: s.id,
        ...slot,
        papers: papers
          .filter((p) => p.year === year && p.session === s.id)
          .map((p) => ({
            id: p.id,
            paperCode: p.paperCode,
            questionCount: p.questionCount,
            totalMarks: p.totalMarks,
            mine: p.uploaderId === userId,
          })),
      };
    }),
  }));
  const filled = rows.reduce((n, r) => n + r.cells.filter((c) => c.papers.length).length, 0);
  const possible = rows.reduce((n, r) => n + r.cells.filter((c) => c.status !== "none").length, 0);
  return { sessions, rows, filled, possible };
}

export async function libraryQuestions(paperId) {
  const db = await getDb();
  return db
    .select({
      id: schema.libraryQuestions.id,
      number: schema.libraryQuestions.number,
      text: schema.libraryQuestions.text,
      marks: schema.libraryQuestions.marks,
      questionType: schema.libraryQuestions.questionType,
    })
    .from(schema.libraryQuestions)
    .where(eq(schema.libraryQuestions.libraryPaperId, paperId))
    .orderBy(asc(schema.libraryQuestions.position));
}

/** The course-paper fields a library paper becomes when a student practises it. */
export function coursePaperFields(p) {
  return {
    examType: "final",
    term: sessionInfo(p.level, p.session)?.term ?? "Annual",
    year: p.year,
    university: sourceName(p),
    heldOn: null,
  };
}

/**
 * A shared paper with (nearly) the same questions as `texts`, uploaded under another slot.
 * Compares against ready, visible shared papers of the same level and subject.
 */
export async function findSimilarSharedPaper(meta, texts) {
  const db = await getDb();
  const papers = await db
    .select({ id: L.id })
    .from(L)
    .where(
      and(
        eq(L.visibility, "shared"),
        eq(L.hidden, false),
        eq(L.status, "ready"),
        eq(L.level, meta.level),
        eq(L.subjectId, meta.subjectId),
      ),
    );
  if (papers.length === 0) return null;
  const rows = await db
    .select({ paperId: schema.libraryQuestions.libraryPaperId, text: schema.libraryQuestions.text })
    .from(schema.libraryQuestions)
    .where(
      inArray(
        schema.libraryQuestions.libraryPaperId,
        papers.map((p) => p.id),
      ),
    );
  const byPaper = new Map(papers.map((p) => [p.id, []]));
  for (const r of rows) byPaper.get(r.paperId)?.push(r.text);
  return findContentDuplicate(
    texts,
    [...byPaper].map(([id, list]) => ({ id, texts: list })),
  );
}
