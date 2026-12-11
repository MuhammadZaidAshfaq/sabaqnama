import { similarity, normaliseGuide, scoreAttempt } from "@/lib/practice";

// Mock exams: a deterministic BLUEPRINT (structure + topic plan) is built from the student's own
// data, and the AI only fills it in. The structure therefore always matches the real paper.

/** Used when a course has no scanned paper yet: a typical 50-mark university final. */
export const DEFAULT_STRUCTURE = [
  { number: "Q1", marks: 10, questionType: "theory" },
  { number: "Q2", marks: 10, questionType: "numerical" },
  { number: "Q3", marks: 8, questionType: "theory" },
  { number: "Q4", marks: 8, questionType: "design" },
  { number: "Q5", marks: 8, questionType: "numerical" },
  { number: "Q6", marks: 6, questionType: "short" },
];

const MAX_ROWS = 12;

/** The latest paper's questions become the mock's structure (number, marks, type). */
export function structureFrom(referenceQuestions) {
  if (!referenceQuestions.length) return DEFAULT_STRUCTURE;
  const known = referenceQuestions.map((q) => q.marks).filter((m) => typeof m === "number" && m > 0);
  const fallback = known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : 5;
  return referenceQuestions.slice(0, MAX_ROWS).map((q) => ({
    number: q.number,
    marks: q.marks && q.marks > 0 ? q.marks : fallback,
    questionType: q.questionType,
  }));
}

/** Orders topics by the chosen focus, using the Exam Radar rows. */
export function rankTopics(topics, radarRows, focus) {
  const byId = new Map(radarRows.map((r) => [r.topicId, r]));
  const scored = topics.map((t, position) => {
    const r = byId.get(t.id) ?? { likelihood: 0, avgMarks: 0, priority: 0, appearances: 0 };
    const radar = r.likelihood * (r.avgMarks || 1);
    return { topic: t, position, radar, weak: r.priority, appearances: r.appearances };
  });
  if (focus === "syllabus") return scored.sort((a, b) => a.position - b.position).map((s) => s.topic);
  const key = focus === "weak" && scored.some((s) => s.weak > 0) ? "weak" : "radar";
  return scored
    .sort((a, b) => b[key] - a[key] || b.appearances - a.appearances || a.position - b.position)
    .map((s) => s.topic);
}

/**
 * Builds the blueprint: the highest-mark rows go to the highest-ranked topics, so a
 * "radar" mock puts the big questions on the topics that come back most.
 * bank: [{ topicId, text, questionType }]
 */
export function buildBlueprint({ structure, rankedTopics, bank }) {
  if (!rankedTopics.length) throw new Error("A mock paper needs syllabus topics.");
  const order = structure.map((row, i) => ({ ...row, i })).sort((a, b) => b.marks - a.marks || a.i - b.i);
  const topicFor = new Map();
  order.forEach((row, k) => topicFor.set(row.i, rankedTopics[k % rankedTopics.length]));
  return structure.map((row, i) => {
    const topic = topicFor.get(i);
    const onTopic = bank.filter((q) => q.topicId === topic.id);
    const sameType = onTopic.filter((q) => q.questionType === row.questionType);
    const examples = [...sameType, ...onTopic.filter((q) => q.questionType !== row.questionType)]
      .slice(0, 2)
      .map((q) => q.text);
    return {
      row: i + 1,
      number: row.number,
      marks: row.marks,
      questionType: row.questionType,
      topicId: topic.id,
      topicName: topic.name,
      topicDescription: topic.description,
      examples,
    };
  });
}

/**
 * Verifies the model's paper against the blueprint: every row present, guides adding up to
 * the row's marks, and no question copied from the student's past papers.
 */
export function verifyMock(blueprint, output, bankTexts) {
  const byRow = new Map(output.questions.map((q) => [q.row, q]));
  const missing = blueprint.filter((b) => !byRow.has(b.row)).map((b) => b.row);
  const copied = [];
  const items = blueprint.map((b) => {
    const q = byRow.get(b.row);
    if (!q) return null;
    if (bankTexts.some((t) => similarity(t, q.question) > 0.7)) copied.push(b.row);
    return {
      number: b.number,
      topicId: b.topicId,
      questionType: b.questionType,
      marks: b.marks,
      question: q.question.trim(),
      markingGuide: { points: normaliseGuide(q.markingGuide, b.marks), modelAnswer: q.modelAnswer.trim() },
    };
  });
  return { items, missing, copied };
}

/**
 * Turns the model's batch marking into final marks. Unanswered questions get 0 without
 * being sent to the AI; marks are clamped and summed on the server, never trusted.
 */
export function scoreMock(items, grade) {
  const byIndex = new Map((grade?.items ?? []).map((g) => [g.index, g]));
  return items.map((it, i) => {
    const guide = it.markingGuide.points;
    if (!it.answer.trim()) {
      return {
        id: it.id,
        awarded: 0,
        feedback: {
          points: guide.map((g) => ({ point: g.point, max: g.marks, awarded: 0, comment: "Not answered." })),
          note: "Not answered.",
        },
      };
    }
    const g = byIndex.get(i + 1);
    const { points, score } = scoreAttempt(guide, { points: g?.points ?? [] });
    return { id: it.id, awarded: score, feedback: { points, note: g?.feedback?.trim() || "" } };
  });
}

/** Per-topic totals for the results page. */
export function topicBreakdown(items, topicsById) {
  const map = new Map();
  for (const it of items) {
    const key = it.topicId ?? "none";
    const row = map.get(key) ?? {
      topicId: it.topicId,
      name: topicsById.get(it.topicId)?.name ?? "Untagged",
      awarded: 0,
      marks: 0,
    };
    row.awarded += it.awarded ?? 0;
    row.marks += it.marks;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => a.awarded / a.marks - b.awarded / b.marks);
}
