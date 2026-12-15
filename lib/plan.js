// Exam-day plan: spreads the Radar's "study next" topics over the days left before the exam.
// Pure function, so it runs the same on the server (dashboard) and in the browser (Radar tab).

const DAY_MS = 86_400_000;
const toDay = (iso) => Date.parse(`${iso}T00:00:00Z`);
const addDays = (iso, n) => new Date(toDay(iso) + n * DAY_MS).toISOString().slice(0, 10);

export function daysBetween(fromIso, toIso) {
  if (!fromIso || !toIso) return null;
  return Math.round((toDay(toIso) - toDay(fromIso)) / DAY_MS);
}

/**
 * topics: Radar rows ({ topicId, name, priority, likelihood, appearances }).
 * Returns up to `maxDays` days from today: { date, kind, items: [{ topicId, name, questions }] }.
 * kind: "study" | "mock" (a timed mock, 2 days before when there is room) | "light" (the last day).
 */
export function buildStudyPlan({ examDate, today, topics, maxDays = 14 }) {
  const left = daysBetween(today, examDate);
  if (left == null || left < 1) return [];

  // Topics worth studying, most urgent first. With no priorities yet, fall back to how often they come up.
  let ranked = topics.filter((t) => t.priority > 0).sort((a, b) => b.priority - a.priority);
  if (ranked.length === 0) {
    ranked = topics.filter((t) => t.appearances > 0).sort((a, b) => b.likelihood - a.likelihood);
  }
  if (ranked.length === 0) return [];

  // A queue where urgent topics appear more often (one slot per 25 priority points, at least one).
  const queue = ranked.flatMap((t) =>
    Array.from({ length: Math.max(1, Math.ceil((t.priority || 25) / 25)) }, () => t),
  );
  // Interleave so the same topic is not on two days running: take slots round-robin by rank.
  const ordered = [];
  const buckets = ranked.map((t) => queue.filter((q) => q.topicId === t.topicId));
  while (buckets.some((b) => b.length)) for (const b of buckets) if (b.length) ordered.push(b.shift());

  const days = [];
  let cursor = 0;
  const take = (n) => {
    const picked = [];
    for (let tries = 0; picked.length < n && tries < ordered.length * 2; tries += 1) {
      const t = ordered[cursor % ordered.length];
      cursor += 1;
      if (!picked.some((p) => p.topicId === t.topicId)) picked.push(t);
    }
    return picked;
  };

  for (let i = 0; i < Math.min(left, maxDays); i += 1) {
    const date = addDays(today, i);
    const before = left - i; // days from this day to the exam
    if (before === 1) {
      days.push({
        date,
        kind: "light",
        items: ranked.slice(0, 2).map((t) => ({ topicId: t.topicId, name: t.name, questions: 0 })),
      });
    } else if (before === 2 && left >= 4) {
      days.push({ date, kind: "mock", items: [] });
    } else {
      days.push({
        date,
        kind: "study",
        items: take(ranked.length > 1 ? 2 : 1).map((t) => ({
          topicId: t.topicId,
          name: t.name,
          questions: t.priority >= 50 ? 2 : 1,
        })),
      });
    }
  }
  return days;
}
