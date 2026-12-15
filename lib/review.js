// Spaced repetition for practice questions. An answer without full marks brings the question
// back tomorrow; each later full-marks answer pushes it further out (3 days, then 7). Full marks
// at the last step retires it. A miss at any step starts the ladder again.

export const REVIEW_STEPS = [1, 3, 7];

/** "YYYY-MM-DD" in Pakistan time (UTC+5), `addDays` days from `now`. */
export function pkDate(now = new Date(), addDays = 0) {
  const offsetMs = (Number(process.env.APP_UTC_OFFSET_MINUTES) || 300) * 60 * 1000;
  const d = new Date(now.getTime() + offsetMs + addDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/**
 * What to do with a question's review after an answer is marked.
 * existing: the current review row or null. Returns { step, dueOn } to save, or null to retire.
 */
export function nextReview(existing, score, total, now = new Date()) {
  const full = total > 0 && score >= total;
  if (!full) return { step: 0, dueOn: pkDate(now, REVIEW_STEPS[0]) };
  if (!existing) return null; // full marks the first time: nothing to review
  const step = existing.step + 1;
  if (step >= REVIEW_STEPS.length) return null;
  return { step, dueOn: pkDate(now, REVIEW_STEPS[step]) };
}
