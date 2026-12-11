import { comparePapers, paperLabel, paperSource } from "@/lib/data";

// Exam Radar: plain statistics over the student's own stored papers (no AI here, so the
// numbers are exact and explainable). Inputs are plain rows from the database.

const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

/** Newer papers count more: the oldest paper weighs 0.5, the newest 1.0. */
export function recencyWeights(n) {
  if (n <= 1) return [1];
  return Array.from({ length: n }, (_, i) => 0.5 + 0.5 * (i / (n - 1)));
}

export function heatLabel(likelihood) {
  if (likelihood >= 0.7) return "hot";
  if (likelihood >= 0.4) return "warm";
  if (likelihood > 0) return "cold";
  return "unseen";
}

/**
 * topics: [{id, name}], papers: ready papers, questions: [{paperId, topicId, marks}],
 * attempts: [{topicId, score, totalMarks, createdAt}] (newest first)
 */
export function computeRadar({ topics, papers, questions, attempts }) {
  const ordered = [...papers].sort(comparePapers);
  const weights = recencyWeights(ordered.length);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const paperIndex = new Map(ordered.map((p, i) => [p.id, i]));

  // marks[topicId][paperIndex] = marks that topic carried in that paper
  const marks = new Map(topics.map((t) => [t.id, new Array(ordered.length).fill(0)]));
  const present = new Map(topics.map((t) => [t.id, new Array(ordered.length).fill(false)]));
  const counts = new Map(topics.map((t) => [t.id, 0]));
  let untagged = 0;

  for (const q of questions) {
    const i = paperIndex.get(q.paperId);
    if (i === undefined) continue;
    if (!q.topicId || !marks.has(q.topicId)) {
      untagged += 1;
      continue;
    }
    // A question with no printed marks still counts as "asked"; it adds 0 marks.
    marks.get(q.topicId)[i] += q.marks ?? 0;
    present.get(q.topicId)[i] = true;
    counts.set(q.topicId, counts.get(q.topicId) + 1);
  }

  const mastery = new Map();
  for (const t of topics) {
    const recent = attempts.filter((a) => a.topicId === t.id).slice(0, 3);
    mastery.set(
      t.id,
      recent.length ? recent.reduce((s, a) => s + a.score / a.totalMarks, 0) / recent.length : null,
    );
  }

  const n = ordered.length || 1;
  const rows = topics.map((t) => {
    const p = present.get(t.id);
    const m = marks.get(t.id);
    const appearances = p.filter(Boolean).length;
    const likelihood = ordered.length
      ? p.reduce((s, hit, i) => s + (hit ? weights[i] : 0), 0) / weightSum
      : 0;
    const avgMarks = m.reduce((a, b) => a + b, 0) / n;
    const lastIndex = p.lastIndexOf(true);
    return {
      topicId: t.id,
      name: t.name,
      appearances,
      questionCount: counts.get(t.id),
      likelihood: round(likelihood),
      avgMarks: round(avgMarks, 1),
      totalMarks: round(
        m.reduce((a, b) => a + b, 0),
        1,
      ),
      lastSeen: lastIndex >= 0 ? paperLabel(ordered[lastIndex]) : null,
      mastery: mastery.get(t.id) === null ? null : round(mastery.get(t.id)),
      heat: heatLabel(likelihood),
      marksByPaper: m.map((x) => round(x, 1)),
    };
  });

  // Priority = how likely it is × how many marks it usually carries × how much you still need.
  const maxAvg = Math.max(...rows.map((r) => r.avgMarks), 0);
  for (const r of rows) {
    const weight = maxAvg > 0 ? r.avgMarks / maxAvg : r.appearances > 0 ? 1 : 0;
    const gap = 1 - (r.mastery ?? 0);
    r.priority = Math.round(100 * r.likelihood * weight * gap);
  }

  const totalTagged = rows.reduce((s, r) => s + r.questionCount, 0);
  return {
    papers: ordered.map((p) => ({
      id: p.id,
      label: paperLabel(p),
      source: paperSource(p),
      university: p.university ?? null,
      heldOn: p.heldOn ?? null,
      totalMarks: p.totalMarks,
    })),
    topics: rows,
    studyNext: [...rows]
      .filter((r) => r.priority > 0)
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 5),
    summary: {
      paperCount: ordered.length,
      questionCount: totalTagged + untagged,
      untagged,
      hotCount: rows.filter((r) => r.heat === "hot").length,
      unseenCount: rows.filter((r) => r.heat === "unseen").length,
    },
  };
}
