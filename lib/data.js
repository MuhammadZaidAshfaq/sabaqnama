import "server-only";
import { and, eq, asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ApiError } from "@/lib/http";

// Every lookup filters by BOTH the record id and the logged-in user's id, so changing
// an id in the URL can never reveal another student's data (guide §13, access control).

async function owned(table, id, userId, label) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(table)
    .where(and(eq(table.id, id), eq(table.userId, userId)));
  if (!row) throw new ApiError(404, `${label} not found.`);
  return row;
}

export const getOwnedCourse = (id, userId) => owned(schema.courses, id, userId, "Course");
export const getOwnedTopic = (id, userId) => owned(schema.topics, id, userId, "Topic");

/**
 * Verifies an AI topic list (from a pasted outline, or a drafted one) and saves it to the
 * course: trims, drops duplicates (case-insensitive) and anything already there, and — in
 * "replace" mode — clears the course's existing topics first. Shared by both syllabus routes.
 */
export async function saveSyllabusTopics(course, user, rawTopics, mode) {
  const existing = mode === "append" ? await listTopics(course.id, user.id) : [];
  const seen = new Set(existing.map((t) => t.name.toLowerCase()));
  const fresh = [];
  for (const t of rawTopics) {
    const name = t.name
      .replace(/^(week|lecture|unit|chapter|module)\s*[\d\-–]+\s*[:.\-–]\s*/i, "") // "Week 3: A*" → "A*"
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
    if (name.length < 2 || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    fresh.push({ name, description: t.description.trim().slice(0, 240) || null });
  }
  if (fresh.length === 0) throw new ApiError(422, "No new topics were found.");

  const db = await getDb();
  return db.transaction(async (tx) => {
    if (mode === "replace") {
      await tx
        .delete(schema.topics)
        .where(and(eq(schema.topics.courseId, course.id), eq(schema.topics.userId, user.id)));
    }
    return tx
      .insert(schema.topics)
      .values(
        fresh.slice(0, 30 - existing.length).map((t, i) => ({
          ...t,
          courseId: course.id,
          userId: user.id,
          position: existing.length + i,
        })),
      )
      .returning();
  });
}
export const getOwnedPaper = (id, userId) => owned(schema.papers, id, userId, "Paper");
export const getOwnedQuestion = (id, userId) => owned(schema.questions, id, userId, "Question");
export const getOwnedPractice = (id, userId) => owned(schema.practiceItems, id, userId, "Practice question");
export const getOwnedMock = (id, userId) => owned(schema.mockPapers, id, userId, "Mock paper");

export async function listTopics(courseId, userId) {
  const db = await getDb();
  return db
    .select()
    .from(schema.topics)
    .where(and(eq(schema.topics.courseId, courseId), eq(schema.topics.userId, userId)))
    .orderBy(asc(schema.topics.position), asc(schema.topics.createdAt));
}

// Within one year: board annual exams come in spring, Cambridge's June series in summer,
// supplementary exams and Cambridge's November series in autumn.
export const TERM_ORDER = {
  Spring: 1,
  Annual: 2,
  Summer: 3,
  June: 3,
  Supplementary: 4,
  Fall: 5,
  November: 5,
};
export const EXAM_ORDER = { quiz: 0, mid: 1, final: 2 };

/** Oldest paper first: by year, then term, then quiz → mid → final. */
export function comparePapers(a, b) {
  return (
    a.year - b.year ||
    TERM_ORDER[a.term] - TERM_ORDER[b.term] ||
    EXAM_ORDER[a.examType] - EXAM_ORDER[b.examType] ||
    new Date(a.createdAt) - new Date(b.createdAt)
  );
}

const EXAM_WORD = { quiz: "Quiz", mid: "Mid", final: "Final" };
const SESSION_LABEL = {
  Annual: "Annual",
  Supplementary: "Supplementary",
  June: "May/June",
  November: "Oct/Nov",
};

/** "Fall 2024 Final", or "Annual 2024" / "May/June 2023" for board and Cambridge sessions. */
export const paperLabel = (p) =>
  SESSION_LABEL[p.term]
    ? `${SESSION_LABEL[p.term]} ${p.year}`
    : `${p.term} ${p.year} ${EXAM_WORD[p.examType]}`;

/** "University of Lahore · Fall 2024 Final" — where and when a paper is from. */
export const paperSource = (p) => [p.university, paperLabel(p)].filter(Boolean).join(" · ");
