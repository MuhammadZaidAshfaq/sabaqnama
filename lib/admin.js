import "server-only";
import { and, count, desc, eq, gt, gte, ilike, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { ApiError } from "@/lib/http";
import { summarizeStatus } from "@/lib/status";
import { slotLabel } from "@/lib/catalog";

const DAY = 86_400_000;
export const ADMIN_PAGE_SIZE = 20;

/** Admin accounts come from ADMIN_EMAILS (comma-separated); the default is admin@sabaqnama.app. */
export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "admin@sabaqnama.app")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export const isAdmin = (user) => Boolean(user?.email && adminEmails().includes(user.email.toLowerCase()));

/** For API routes: a student who is not an admin gets the same 404 as a page that does not exist. */
export async function requireAdmin(req) {
  const user = await requireUser(req);
  if (!isAdmin(user)) throw new ApiError(404, "Not found.");
  return user;
}

const num = (rows) => Number(rows[0]?.n ?? 0);

/** Site-wide numbers for the admin page. Counts only; sample data is left out. */
export async function adminOverview() {
  const db = await getDb();
  const S = schema;
  const weekAgo = new Date(Date.now() - 7 * DAY);
  const dayAgo = new Date(Date.now() - DAY);
  const [
    users,
    newUsers,
    courses,
    papers,
    failed,
    questions,
    reviewed,
    agreed,
    practice,
    mocks,
    library,
    hidden,
    reported,
  ] = await Promise.all([
    db.select({ n: count() }).from(S.users),
    db.select({ n: count() }).from(S.users).where(gte(S.users.createdAt, weekAgo)),
    db.select({ n: count() }).from(S.courses).where(eq(S.courses.isSample, false)),
    db
      .select({ n: count() })
      .from(S.papers)
      .innerJoin(S.courses, eq(S.papers.courseId, S.courses.id))
      .where(eq(S.courses.isSample, false)),
    db
      .select({ n: count() })
      .from(S.papers)
      .innerJoin(S.courses, eq(S.papers.courseId, S.courses.id))
      .where(and(eq(S.courses.isSample, false), eq(S.papers.status, "failed"))),
    db
      .select({ n: count() })
      .from(S.questions)
      .innerJoin(S.courses, eq(S.questions.courseId, S.courses.id))
      .where(eq(S.courses.isSample, false)),
    db
      .select({ n: count() })
      .from(S.questions)
      .innerJoin(S.courses, eq(S.questions.courseId, S.courses.id))
      .where(and(eq(S.courses.isSample, false), eq(S.questions.reviewed, true))),
    db
      .select({ n: count() })
      .from(S.questions)
      .innerJoin(S.courses, eq(S.questions.courseId, S.courses.id))
      .where(
        and(
          eq(S.courses.isSample, false),
          eq(S.questions.reviewed, true),
          sql`${S.questions.topicId} is not distinct from ${S.questions.aiTopicId}`,
        ),
      ),
    db.select({ n: count() }).from(S.attempts),
    db.select({ n: count() }).from(S.mockPapers),
    db.select({ n: count() }).from(S.libraryPapers).where(eq(S.libraryPapers.visibility, "shared")),
    db.select({ n: count() }).from(S.libraryPapers).where(eq(S.libraryPapers.hidden, true)),
    db.select({ n: count() }).from(S.libraryPapers).where(gt(S.libraryPapers.reportCount, 0)),
  ]);
  const usage = await db
    .select({ ok: S.aiUsage.ok, model: S.aiUsage.model, ms: S.aiUsage.ms, kind: S.aiUsage.kind })
    .from(S.aiUsage)
    .where(gte(S.aiUsage.createdAt, dayAgo))
    .limit(5000);
  const byKind = new Map();
  for (const r of usage) {
    const k = byKind.get(r.kind) ?? { kind: r.kind, calls: 0, ok: 0 };
    k.calls += 1;
    if (r.ok) k.ok += 1;
    byKind.set(r.kind, k);
  }
  const rev = num(reviewed);
  return {
    users: num(users),
    newUsers: num(newUsers),
    courses: num(courses),
    papers: num(papers),
    failedPapers: num(failed),
    questions: num(questions),
    tagging: { reviewed: rev, agreed: num(agreed), rate: rev ? num(agreed) / rev : null },
    attempts: num(practice),
    mocks: num(mocks),
    library: { shared: num(library), hidden: num(hidden), reported: num(reported) },
    ai: { ...summarizeStatus(usage), byKind: [...byKind.values()].sort((a, b) => b.calls - a.calls) },
  };
}

/** One page of accounts, newest first, with how much each one has used the app. */
export async function adminUsers({ page = 1, q = "" } = {}) {
  const db = await getDb();
  const U = schema.users;
  const term = q.trim();
  const where = term ? or(ilike(U.name, `%${term}%`), ilike(U.email, `%${term}%`)) : undefined;
  const dayAgo = new Date(Date.now() - DAY);
  const [total] = await db.select({ n: count() }).from(U).where(where);
  const rows = await db
    .select({
      id: U.id,
      name: U.name,
      email: U.email,
      studyLevel: U.studyLevel,
      university: U.university,
      createdAt: U.createdAt,
      courses:
        sql`(select count(*) from ${schema.courses} c where c.user_id = "users"."id" and c.is_sample = false)`.mapWith(
          Number,
        ),
      papers:
        sql`(select count(*) from ${schema.papers} p join ${schema.courses} c on c.id = p.course_id where p.user_id = "users"."id" and c.is_sample = false)`.mapWith(
          Number,
        ),
      aiToday:
        sql`(select count(*) from ${schema.aiUsage} a where a.user_id = "users"."id" and a.created_at >= ${dayAgo.toISOString()})`.mapWith(
          Number,
        ),
    })
    .from(U)
    .where(where)
    .orderBy(desc(U.createdAt))
    .limit(ADMIN_PAGE_SIZE)
    .offset((page - 1) * ADMIN_PAGE_SIZE);
  const n = Number(total?.n ?? 0);
  return { users: rows, total: n, page, pages: Math.max(1, Math.ceil(n / ADMIN_PAGE_SIZE)) };
}

/** Shared library papers that students reported, most reports first (the moderation queue). */
export async function adminReportedPapers() {
  const db = await getDb();
  const L = schema.libraryPapers;
  const papers = await db
    .select({
      id: L.id,
      level: L.level,
      subjectId: L.subjectId,
      boardId: L.boardId,
      classGrade: L.classGrade,
      year: L.year,
      session: L.session,
      paperCode: L.paperCode,
      hidden: L.hidden,
      reportCount: L.reportCount,
      questionCount: L.questionCount,
      createdAt: L.createdAt,
    })
    .from(L)
    .where(or(gt(L.reportCount, 0), eq(L.hidden, true)))
    .orderBy(desc(L.reportCount), desc(L.createdAt))
    .limit(50);
  if (!papers.length) return [];
  const reasons = await db
    .select({ paperId: schema.libraryReports.libraryPaperId, reason: schema.libraryReports.reason })
    .from(schema.libraryReports)
    .orderBy(desc(schema.libraryReports.createdAt))
    .limit(500);
  return papers.map((p) => ({
    ...p,
    label: slotLabel(p),
    reasons: reasons
      .filter((r) => r.paperId === p.id)
      .map((r) => r.reason)
      .slice(0, 5),
  }));
}

/** Hide a shared paper from every student, or put it back. */
export async function setLibraryPaperHidden(id, hidden) {
  const db = await getDb();
  const [row] = await db
    .update(schema.libraryPapers)
    .set({ hidden })
    .where(and(eq(schema.libraryPapers.id, id), eq(schema.libraryPapers.visibility, "shared")))
    .returning({ id: schema.libraryPapers.id, hidden: schema.libraryPapers.hidden });
  if (!row) throw new ApiError(404, "That shared paper was not found.");
  return row;
}
