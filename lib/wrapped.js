// Exam Wrapped: a course's whole prep summed up on one card (like a year-in-review), built from
// the student's own rows. Pure, so it is tested without a database.

const pkDay = (d) => new Date(new Date(d).getTime() + 5 * 3_600_000).toISOString().slice(0, 10);
const pct = (score, total) => (total > 0 ? Math.round((100 * score) / total) : 0);

/** Longest run of consecutive days in a list of "YYYY-MM-DD" strings. */
export function longestStreak(days) {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const d of sorted) {
    run = prev && Date.parse(`${d}T00:00:00Z`) - Date.parse(`${prev}T00:00:00Z`) === 86_400_000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/**
 * papers: [{ createdAt }], questionCount: number, topics: [{ id, name }],
 * attempts: practice answers [{ topicId, score, totalMarks, createdAt }] (any order),
 * mocks: submitted mocks [{ score, totalMarks, submittedAt }].
 */
export function summarizeWrapped({ papers, questionCount, topics, attempts, mocks }) {
  const byTime = [...attempts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const names = new Map(topics.map((t) => [t.id, t.name]));

  // Per topic: first and latest score, and the average of the last three.
  const perTopic = new Map();
  for (const a of byTime) {
    if (!a.topicId || !names.has(a.topicId)) continue;
    const list = perTopic.get(a.topicId) ?? [];
    list.push(a.score / a.totalMarks);
    perTopic.set(a.topicId, list);
  }
  let strongest = null;
  let improved = null;
  for (const [id, list] of perTopic) {
    const recent = list.slice(-3);
    const mastery = recent.reduce((s, x) => s + x, 0) / recent.length;
    if (!strongest || mastery > strongest.raw) strongest = { name: names.get(id), raw: mastery };
    if (list.length >= 2) {
      const gain = Math.round((list.at(-1) - list[0]) * 100);
      if (gain > 0 && (!improved || gain > improved.gain)) improved = { name: names.get(id), gain };
    }
  }

  const days = [
    ...attempts.map((a) => a.createdAt),
    ...mocks.map((m) => m.submittedAt),
    ...papers.map((p) => p.createdAt),
  ]
    .filter(Boolean)
    .map(pkDay);
  const totalScore = attempts.reduce((s, a) => s + a.score, 0);
  const totalMarks = attempts.reduce((s, a) => s + a.totalMarks, 0);
  const bestMock = mocks.reduce((best, m) => Math.max(best, pct(m.score ?? 0, m.totalMarks)), 0);

  return {
    papers: papers.length,
    questions: questionCount,
    answers: attempts.length,
    fullMarks: attempts.filter((a) => a.score >= a.totalMarks).length,
    averageScore: attempts.length ? pct(totalScore, totalMarks) : null,
    mocks: mocks.length,
    bestMock: mocks.length ? bestMock : null,
    studyDays: new Set(days).size,
    longestStreak: longestStreak(days),
    strongest: strongest && { name: strongest.name, mastery: Math.round(strongest.raw * 100) },
    improved,
  };
}
